import {Router} from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Product from '../models/Product.js';
import mongoose from 'mongoose';
import {requireAdmin} from '../middleware/auth.js';
const router=Router();
const uploadDir=path.resolve('server/uploads'); fs.mkdirSync(uploadDir,{recursive:true});
const storage=multer.diskStorage({destination:uploadDir,filename:(req,file,cb)=>cb(null,`${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname).toLowerCase()}`)});
const upload=multer({storage,limits:{fileSize:5*1024*1024},fileFilter:(req,file,cb)=>cb(null,/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype))});
async function categoryNames(values){
 const ids=values.filter(v=>/^[a-f0-9]{24}$/i.test(String(v)));
 let docs=[];
 if(ids.length){
  const objectIds=ids.map(id=>new mongoose.Types.ObjectId(id));
  for(const collection of ['categories','productcategories','product_categories','productCategories','Categories']){
   try{docs=await Product.db.collection(collection).find({_id:{$in:objectIds}}).toArray();if(docs.length)break}catch{}
  }
 }
 const readName=d=>{
  const candidates=[d.name,d.title,d.categoryName,d.category_name,d.label,d.displayName,d.display_name,d.CategoryName,d.categoryTitle,d.category_title,d.category];
  const found=candidates.find(v=>typeof v==='string'&&v.trim());
  return found?found.trim():'';
 };
 const map=new Map(docs.map(d=>[String(d._id),readName(d)]).filter(([,name])=>name));
 let fallbackIndex=0;
 return values.map(v=>{
  const raw=String(v),isId=/^[a-f0-9]{24}$/i.test(raw);
  let label=map.get(raw);
  if(!label)label=isId?'Other items':raw;
  if(isId&&!map.has(raw))fallbackIndex++;
  return {value:raw,label};
 });
}
router.get('/',async(req,res)=>{try{const q={};if(req.query.category&&req.query.category!=='All')q.category=req.query.category;if(req.query.search)q.$or=[{name:{$regex:req.query.search,$options:'i'}},{category:{$regex:req.query.search,$options:'i'}}];if(req.query.available==='true')q.available=true;const products=await Product.find(q).sort({featured:-1,createdAt:-1}).lean();const vals=[...new Set(products.map(p=>String(p.category)))];const cats=await categoryNames(vals);const map=new Map(cats.map(c=>[c.value,c.label]));res.json(products.map(p=>({...p,categoryId:String(p.category),category:map.get(String(p.category))||p.category})));}catch(e){console.error(e);res.status(500).json({message:'Could not load products'})}});
router.get('/categories',async(req,res)=>{try{const vals=await Product.distinct('category');res.json(await categoryNames(vals.map(String)))}catch{res.status(500).json({message:'Could not load categories'})}});
router.post('/',requireAdmin,upload.single('imageFile'),async(req,res)=>{try{const data=parseBody(req);if(req.file)data.image=`/uploads/${req.file.filename}`;const p=await Product.create(data);res.status(201).json(p)}catch(e){res.status(400).json({message:e.message||'Could not create product'})}});
router.put('/:id',requireAdmin,upload.single('imageFile'),async(req,res)=>{try{const data=parseBody(req);if(req.file)data.image=`/uploads/${req.file.filename}`;const p=await Product.findByIdAndUpdate(req.params.id,data,{new:true,runValidators:true});if(!p)return res.status(404).json({message:'Product not found'});res.json(p)}catch(e){res.status(400).json({message:e.message||'Could not update product'})}});
router.delete('/:id',requireAdmin,async(req,res)=>{try{const p=await Product.findByIdAndDelete(req.params.id);if(!p)return res.status(404).json({message:'Product not found'});res.json({message:'Product deleted'})}catch{res.status(400).json({message:'Invalid product ID'})}});
function parseBody(req){const b=req.body;return {name:b.name,category:b.categoryId||b.category,price:Number(b.price),oldPrice:b.oldPrice?Number(b.oldPrice):undefined,description:b.description||'',image:b.image||'',tag:b.tag||'',available:b.available==='true'||b.available===true,featured:b.featured==='true'||b.featured===true};}
export default router;
