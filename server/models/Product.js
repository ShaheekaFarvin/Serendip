import mongoose from 'mongoose';
const productSchema = new mongoose.Schema({
  name:{type:String,required:true,trim:true,maxlength:140}, category:{type:String,required:true,trim:true},
  price:{type:Number,required:true,min:0}, oldPrice:{type:Number,min:0}, description:{type:String,default:'',maxlength:3000},
  image:{type:String,default:''}, images:[String], tag:{type:String,default:''}, available:{type:Boolean,default:true},
  featured:{type:Boolean,default:false}, options:[{name:String,values:[String]}]
},{timestamps:true});
export default mongoose.model('Product',productSchema);
