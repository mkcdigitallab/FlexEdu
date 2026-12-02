import { create } from 'zustand'
export type Theme='dark'|'light'|'system'
type PreferencesState={theme:Theme;setTheme:(theme:Theme)=>void}
function readTheme():Theme{return localStorage.getItem('flexedu.theme')==='dark'?'dark':'light'}
export const usePreferences=create<PreferencesState>((set)=>({theme:readTheme(),setTheme:(theme)=>{localStorage.setItem('flexedu.theme',theme);set({theme})}}))