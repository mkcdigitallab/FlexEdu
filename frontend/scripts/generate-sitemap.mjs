import { readFile, writeFile } from 'node:fs/promises'

const configuredUrl=process.env.SITE_URL?.trim()
if(!configuredUrl){
 console.warn('SITE_URL absent : génération du sitemap ignorée. Configurez SITE_URL au déploiement.')
 process.exit(0)
}
let origin
try{origin=new URL(configuredUrl).origin}catch{throw new Error('SITE_URL doit être une URL absolue valide.')}
const paths=['/','/courses']
const urls=paths.map(path=>'  <url><loc>'+origin+path+'</loc></url>').join('\n')
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls+'\n</urlset>\n'
await writeFile('public/sitemap.xml',xml)
const robotsPath='public/robots.txt'
const robots=await readFile(robotsPath,'utf8')
const clean=robots.split('\n').filter(line=>!line.startsWith('Sitemap:')).join('\n').trim()
await writeFile(robotsPath,clean+'\nSitemap: '+origin+'/sitemap.xml\n')
console.log('Sitemap généré pour '+origin)
