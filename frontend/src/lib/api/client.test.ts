import { describe, expect, it } from 'vitest'
import { ApiError, tokenStore } from './client'

describe('API client primitives',()=>{
 it('keeps access token in memory and clears both tokens',()=>{
  tokenStore.set('access-token')
  expect(tokenStore.get()).toBe('access-token')
  tokenStore.setRefresh('refresh-token')
  expect(tokenStore.getRefresh()).toBe('refresh-token')
  tokenStore.clear()
  expect(tokenStore.get()).toBeNull()
  expect(tokenStore.getRefresh()).toBeNull()
 })
 it('normalizes an API error without losing its status or code',()=>{
  const error=new ApiError(403,{code:'FORBIDDEN',message:'Accès refusé',request_id:'req-123'},'Erreur')
  expect(error.status).toBe(403)
  expect(error.code).toBe('FORBIDDEN')
  expect(error.message).toBe('Accès refusé')
  expect(error.requestId).toBe('req-123')
 })
})