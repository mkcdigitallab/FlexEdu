import { create } from 'zustand'
export type Theme='dark'|'light'|'system'
type PreferencesState={theme:Theme;setTheme:(theme:Theme)=>void}
function readTheme():Theme{const saved=localStorage.getItem('flexedu.theme');return saved==='light'||saved==='system'?'light'===saved?'light':'system':'dark'}
export const usePreferences=create<PreferencesState>((set)=>({theme:readTheme(),setTheme:(theme)=>{localStorage.setItem('flexedu.theme',theme);set({theme})}}))