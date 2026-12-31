// Who is signed in. Updates on sign-in, sign-out and token refresh.
import { useEffect, useState, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export function useSession() {
  const [session,setSession]=useState<Session|null>(null);
  const [ready,setReady]=useState(!supabase);
  const [error,setError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const retry=useCallback(()=>{setError(false);setReady(false);setAttempt(n=>n+1)},[]);
  useEffect(()=>{
    if(!supabase)return;
    let cancelled=false;
    const timer=setTimeout(()=>{if(!cancelled){setError(true);setReady(true)}},12000);
    supabase.auth.getSession().then(({data,error:failed})=>{
      if(cancelled)return;
      setSession(data.session);setError(!!failed);setReady(true);
    }).catch(()=>{if(!cancelled){setError(true);setReady(true)}}).finally(()=>clearTimeout(timer));
    const {data}=supabase.auth.onAuthStateChange((_event,next)=>{
      if(cancelled)return;
      clearTimeout(timer);setSession(next);setError(false);setReady(true);
    });
    return ()=>{cancelled=true;clearTimeout(timer);data.subscription.unsubscribe()};
  },[attempt]);
  return {session,ready,error,retry,available:!!supabase};
}
