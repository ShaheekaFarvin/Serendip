import jwt from 'jsonwebtoken';
export function requireAdmin(req,res,next){
  const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
  if(!token) return res.status(401).json({message:'Administrator login required'});
  try { const payload=jwt.verify(token,process.env.JWT_SECRET); if(payload.role!=='admin'||String(payload.email||'').trim().toLowerCase()!==String(process.env.ADMIN_EMAIL||'').trim().toLowerCase()||!process.env.ADMIN_EMAIL) throw new Error('Invalid administrator identity'); req.admin=payload; next(); }
  catch { return res.status(401).json({message:'Session expired. Please sign in again.'}); }
}
