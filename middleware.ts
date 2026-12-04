import { NextResponse, type NextRequest } from "next/server";

function isAgeRestrictedPath(pathname:string){
  return ["/fanxfantasy/unlock","/fanxfantasy/messages","/fanxfantasy/checkout","/fanxfantasy/success","/fanxfantasy/library","/fanxfantasy/character-studio","/fanxfantasy/create","/creator-studio"].some(p=>pathname===p||pathname.startsWith(`${p}/`));
}
function base64url(bytes:ArrayBuffer){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")}
async function verifiedAge(token:string|undefined){
  const secret=process.env.AGE_GATE_SECRET;
  if(!secret||!token)return false;
  const [version,expRaw,sig]=token.split(".");
  if(version!=="v1"||!expRaw||!sig)return false;
  const exp=Number(expRaw);if(!Number.isFinite(exp)||exp<=Math.floor(Date.now()/1000))return false;
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const digest=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(`${version}.${expRaw}`));
  return base64url(digest)===sig;
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if(isAgeRestrictedPath(pathname) && !(await verifiedAge(request.cookies.get("cqa_age_verified")?.value))){
    const url=request.nextUrl.clone();url.pathname="/age-check";url.searchParams.set("returnTo",pathname);return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/creator-studio/:path*", "/fanxfantasy/:path*"] };
