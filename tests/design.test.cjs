const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const ts=require('typescript');const baseline=require('./design-baseline.json');
function snapshot(text,name){
 const ast=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const printer=ts.createPrinter({removeComments:true});const styles=[];const tags=[];const refs=[];
 function walk(n){
  if(ts.isCallExpression(n) && n.expression.getText(ast)==='StyleSheet.create')styles.push(printer.printNode(ts.EmitHint.Unspecified,n.arguments[0],ast));
  ts.forEachChild(n,walk);
 }walk(ast);
 const main=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword));
 function jsx(n){
  if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){
   tags.push(n.tagName.getText(ast));
   for(const attr of n.attributes.properties){if(ts.isJsxAttribute(attr)&&attr.name.getText(ast)==='style'){
    refs.push((attr.initializer?.getText(ast).match(/styles\.[A-Za-z0-9_]+/g)||[]).join(','));
   }}
  }
  ts.forEachChild(n,jsx);
 }if(main)jsx(main);
 return {styles,tags,refs};
}
function styleProperties(text){
 const ast=ts.createSourceFile('styles.ts',`const styles = ${text};`,ts.ScriptTarget.Latest,true);
 const initializer=ast.statements[0].declarationList.declarations[0].initializer;
 const printer=ts.createPrinter({removeComments:true});
 return new Map(initializer.properties.map(property=>[property.name.getText(ast),printer.printNode(ts.EmitHint.Unspecified,property,ast)]));
}
function isSubsequence(expected,actual){
 let index=0;
 for(const value of actual)if(value===expected[index])index++;
 return index===expected.length;
}
for(const [filename,expected] of Object.entries(baseline))test('original design retained: '+filename,()=>{
 const actual=snapshot(fs.readFileSync(filename,'utf8'),filename);
 if(filename==='app/(tabs)/index.tsx'||filename==='app/applications.tsx'){
  const originalStyles=styleProperties(expected.styles[0]);
  const currentStyles=styleProperties(actual.styles[0]);
  for(const [name,value] of originalStyles)assert.equal(currentStyles.get(name),value,`Original style changed: ${name}`);
  assert(isSubsequence(expected.tags,actual.tags),'Original screen elements changed or reordered');
  assert(isSubsequence(expected.refs,actual.refs),'Original style assignments changed or reordered');
  return;
 }
 assert.deepEqual(actual.styles,expected.styles,'StyleSheet changed');
 assert.deepEqual(actual.tags,expected.tags,'Screen element structure changed');
 assert.deepEqual(actual.refs,expected.refs,'Style assignments changed');
});
