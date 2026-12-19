import React,{useEffect,useState} from 'react';
import {AppState,Text,View,Pressable,Alert} from 'react-native';
import {useTheme} from '../theme';
import {studioAudio} from '../../modules/earbud-native';
export function AudioPanel(){
 const {theme:{colors:c}}=useTheme();
 const [mode,set]=useState('');
 function stop(){studioAudio('stop');set('')}
 useEffect(()=>{
   const subscription=AppState.addEventListener('change',s=>{if(s!=='active') stop()});
   return ()=>{subscription.remove();studioAudio('stop')};
 },[]);
 useEffect(()=>{
   if(!mode)return;
   const timer=setTimeout(stop,mode==='Sweep'?8000:['Rain','White','Brown','Ocean'].includes(mode)?1800000:3000);
   return ()=>clearTimeout(timer);
 },[mode]);
 const modes=['Left','Right','Pan','Mono','Phase','Bass','Sweep','Pulse','White','Brown','Rain','Ocean'];
 return <View style={{gap:12}}>
  <Text style={{color:c.onSurface}}>Lower media volume first. Audio plays on the current system output. Compare Mono and Phase for polarity, or Bass for fit and rattles. Noise and nature sounds run for up to 30 minutes.</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
   {modes.map(m=><Pressable key={m} accessibilityRole="button" disabled={!!mode} onPress={()=>studioAudio(m)?set(m):Alert.alert('Audio output unavailable')} style={{minHeight:48,padding:14,borderRadius:20,backgroundColor:c.surfaceContainerHigh}}><Text style={{color:c.onSurface}}>{m}</Text></Pressable>)}
  </View>
  {mode!==''&&<Pressable accessibilityRole="button" onPress={stop} style={{minHeight:52,padding:15,backgroundColor:c.primary,borderRadius:24}}><Text style={{color:'white',fontWeight:'700'}}>Stop {mode}</Text></Pressable>}
 </View>
}
