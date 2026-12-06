import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import {demoProducts} from '../demo-products.js';
if(!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing in .env');
await mongoose.connect(process.env.MONGODB_URI);
for(const item of demoProducts) await Product.updateOne({name:item.name},{$setOnInsert:{...item,available:true}},{upsert:true});
console.log(`Demo catalogue checked: ${demoProducts.length} products across ${new Set(demoProducts.map(x=>x.category)).size} categories.`);
await mongoose.disconnect();
