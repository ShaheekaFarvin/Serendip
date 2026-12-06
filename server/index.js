import 'dotenv/config';
import express from 'express';import cors from 'cors';import mongoose from 'mongoose';import path from 'path';
import authRoutes from './routes/auth.js';import productRoutes from './routes/products.js';import Product from './models/Product.js';import {demoProducts} from './demo-products.js';
const app=express();
app.use(cors({origin:process.env.CLIENT_ORIGIN?.split(',')||'http://localhost:5173'}));app.use(express.json({limit:'1mb'}));app.use('/uploads',express.static(path.resolve('server/uploads')));
app.get('/api/health',(req,res)=>res.json({status:'ok',app:'SERANDIP'}));app.use('/api/auth',authRoutes);app.use('/api/products',productRoutes);
const distDir=path.resolve('dist');
app.use(express.static(distDir));
app.get(/^\/(?!api|uploads).*/,(req,res,next)=>res.sendFile(path.join(distDir,'index.html'),e=>e&&next()));
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({message:err.message||'Server error'})});
const port=process.env.PORT||5000;
try{if(!process.env.MONGODB_URI)throw new Error('MONGODB_URI is missing in .env');await mongoose.connect(process.env.MONGODB_URI);console.log('MongoDB connected');const productCount=await Product.countDocuments();if(productCount===0){await Product.insertMany(demoProducts.map(p=>({...p,available:true})));console.log(`Added ${demoProducts.length} starter products to the empty catalogue.`)}app.listen(port,()=>console.log(`SERANDIP API running at http://localhost:${port}`));}
catch(e){console.error('Startup failed:',e.message);console.error('Check Atlas Network Access, database username/password, cluster status and MONGODB_URI in .env.');process.exit(1)}
