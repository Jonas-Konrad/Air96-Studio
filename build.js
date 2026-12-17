// Builds both apps: node ../build.js (from the app folder)
(async()=>{const m=await import(require('path').join(__dirname,'app/node_modules/@electron/packager/dist/index.js'));const packager=m.packager||m.default;
for(const [platform,arch] of [['darwin','arm64'],['win32','x64']]){const keep=`HID-${platform}-${arch}`;
console.log(await packager({dir:__dirname+'/app',out:__dirname+'/dist',overwrite:true,platform,arch,name:'Air96 Studio',icon:__dirname+'/icons/icon',appBundleId:'de.air96studio.app',asar:{unpack:'**/*.node'},prune:true,electronLanguages:undefined,
ignore:f=>/^\/(test\.js)$/.test(f)||(/node-hid\/prebuilds\/[^/]+/.test(f)&&!f.includes(keep))||/node-hid\/(hidapi|src|binding\.gyp)/.test(f),
win32metadata:{CompanyName:'Jonas Konrad',FileDescription:'Air96 Studio',ProductName:'Air96 Studio'}}));}})().catch(e=>{console.error(e);process.exit(1)});
