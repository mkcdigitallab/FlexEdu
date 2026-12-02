import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
 plugins:[
  react(),
  tailwindcss(),
  VitePWA({
   registerType:'prompt',\n   injectRegister:false,
   includeAssets:['favicon.svg','icon.svg','robots.txt'],
   manifest:{
    name:'FlexEdu — Apprendre autrement',
    short_name:'FlexEdu',
    description:'Des cours, des parcours et des classes en direct pour apprendre à votre rythme.',
    theme_color:'#11172b',
    background_color:'#090d1b',
    display:'standalone',
    start_url:'/',
    icons:[
     {src:'/icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any maskable'}
    ]
   },
   workbox:{
    globPatterns:['**/*.{js,css,html,svg,png,woff2,ico}'],
    navigateFallbackDenylist:[/^\/api\//],
    runtimeCaching:[]
   }
  })
 ],
 server:{host:'0.0.0.0',port:5173}
})