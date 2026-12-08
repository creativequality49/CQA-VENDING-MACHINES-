import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const require=createRequire(import.meta.url);
const Link={__esModule:true,default:({children,...props})=>React.createElement('a',props,children)};
function evaluate(path,mocks={}){
 const code=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const m={exports:{}};new Function('require','module','exports',code)(id=>Object.hasOwn(mocks,id)?mocks[id]:require(id),m,m.exports);return m.exports;
}
const catalog=evaluate('lib/catalog.ts');
const artwork=evaluate('lib/cqa-offer-art.ts');
const shelves=evaluate('lib/cqa-cabinet-offers.ts',{
 './catalog':catalog,
 './cqa-offer-art':artwork,
 './cqa-automation-catalog':evaluate('lib/cqa-automation-catalog.ts'),
 './cqa-marketplace':{},
});
const Image={__esModule:true,default:({src,alt,width,height,className})=>React.createElement('img',{src,alt,width,height,className})};
for(const configured of [false,true]){
 const page=evaluate('app/digital-products/page.tsx',{
  'next/link':Link,
  'next/image':Image,
  '@/lib/catalog':{...catalog,getProductReadiness:()=>({sellable:configured})},
  '@/lib/cqa-offer-art':artwork,
  '@/lib/cqa-cabinet-offers':shelves,
  '@/components/NeonOffer.module.css':{__esModule:true,default:{card:'neon-card'}},
  '@/components/MachineHousing':{MachineHousing:({children})=>React.createElement('div',null,children)},
  './digital-products.css':{},
 });
 const html=renderToStaticMarkup(React.createElement(page.default));
 const products=catalog.machines.flatMap(m=>m.products);
 assert.deepEqual(shelves.DIGITAL_KIT_SHELVES.flatMap(shelf=>shelf.ids).sort(),products.map(product=>product.id).sort());
 for(const product of products){
  const card=html.split(`id="${product.id}" data-cqa-offer-card="true">`)[1]?.split('</article>')[0];
  assert.ok(card,`Missing catalogue card: ${product.id}`);
  assert.ok(card.includes(renderToStaticMarkup(React.createElement('h4',null,product.title))));
  assert.ok(card.includes(renderToStaticMarkup(React.createElement('b',{className:'cqa-digital-price'},product.priceLabel))));
  assert.ok(card.includes('product='+encodeURIComponent(product.id)));
  const image=artwork.digitalKitArt(product.id);
  assert.ok(card.includes(`src="${image}"`));
  assert.ok(fs.existsSync(`public${image}`),`Missing local artwork: ${image}`);
 }
 assert.doesNotMatch(html,/(?:buy|checkout)\.stripe\.com|\/machine\/store|Delivery verified|Ready for purchase/);
 assert.match(html,/This page accepts enquiries only/);
 assert.equal((html.match(/Enquire about this kit/g)||[]).length,products.length);
}
console.log('PASS digital kit preview remains enquiry-only with missing or complete configuration; no asset-delivery or payment claim');
const success=evaluate('app/automations/success/page.tsx',{'next/link':Link});
const html=renderToStaticMarkup(React.createElement(success.default));
assert.match(html,/does not verify a payment or activate a service/);assert.match(html,/contact\?service=automation-implementation/);
assert.doesNotMatch(html,/checkout is complete|Stripe has received/);
console.log('PASS checkout-return page cannot independently imply verified payment');
