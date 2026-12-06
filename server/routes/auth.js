import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {requireAdmin} from '../middleware/auth.js';
const router=Router();
const adminEmail=()=>String(process.env.ADMIN_EMAIL||'').trim().toLowerCase();
const issue=(payload)=>jwt.sign(payload,process.env.JWT_SECRET,{expiresIn:'7d'});
router.post('/register',async(req,res)=>{try{
 const name=String(req.body.name||'').trim(),email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');
 if(name.length<2)return res.status(400).json({message:'Please enter your name.'});
 if(!/^\S+@\S+\.\S+$/.test(email))return res.status(400).json({message:'Enter a valid email address.'});
 if(password.length<8)return res.status(400).json({message:'Password must contain at least 8 characters.'});
 if(email===adminEmail())return res.status(403).json({message:'This email is reserved for the store administrator. Please use the admin sign-in.'});
 if(await User.exists({email}))return res.status(409).json({message:'An account with this email already exists. Please sign in.'});
 const user=await User.create({name,email,password:await bcrypt.hash(password,12)});
 const token=issue({sub:user._id.toString(),email,role:'customer'});res.status(201).json({token,email,name,role:'customer'});
 }catch(e){res.status(400).json({message:e.code===11000?'Email is already registered.':e.message||'Registration failed.'})}});
router.post('/login',async(req,res)=>{try{
 const email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');
 if(!process.env.JWT_SECRET)return res.status(500).json({message:'JWT_SECRET is missing in .env'});
 if(email===adminEmail()){
  const expected=String(process.env.ADMIN_PASSWORD||'');if(!expected)return res.status(500).json({message:'Admin password is not configured.'});
  if(password!==expected)return res.status(401).json({message:'Incorrect administrator email or password.'});
  return res.json({token:issue({email,role:'admin'}),email,name:'Store Administrator',role:'admin'});
 }
 const user=await User.findOne({email}).select('+password');if(!user||!(await bcrypt.compare(password,user.password)))return res.status(401).json({message:'Incorrect email or password.'});
 res.json({token:issue({sub:user._id.toString(),email,role:'customer'}),email,name:user.name,role:'customer'});
 }catch(e){res.status(500).json({message:'Sign in failed.'})}});
router.get('/me',async(req,res)=>{const h=req.headers.authorization||'';try{const t=h.replace(/^Bearer\s+/i,'');const p=jwt.verify(t,process.env.JWT_SECRET);if(p.role==='admin'){if(String(p.email||'').toLowerCase()!==adminEmail())return res.status(401).json({message:'Administrator access has changed. Please sign in again.'});return res.json({email:p.email,name:'Store Administrator',role:'admin'});}const u=await User.findById(p.sub);if(!u)return res.status(401).json({message:'Account no longer exists.'});res.json({email:u.email,name:u.name,role:'customer'});}catch{return res.status(401).json({message:'Please sign in again.'})}});
router.post('/logout',(_req,res)=>res.json({message:'Signed out'}));
export default router;
