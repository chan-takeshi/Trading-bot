import React,{useEffect,useRef,useState} from 'react';
import {AppState,Linking,View,Pressable,Text} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {subscribe,archive,symbols} from './news';
const key='signal-lab-news-v1';
export function useNews(){
 const ref=useRef(null);
 const [feed,set]=useState({items:[],checked:0,status:'Checking'});
 useEffect(()=>{
  const service=subscribe({read:()=>AsyncStorage.getItem(key),write:v=>AsyncStorage.setItem(key,v),update:set});
  ref.current=service;
  const listener=AppState.addEventListener('change',state=>service.foreground(state==='active'));
  return ()=>{listener.remove();service.stop()};
 },[]);
 return {...feed,refresh:()=>ref.current?.refresh()};
}
export function NewsPanel({feed,Card,Button,Heading,T,Label,s}){
 const [filter,select]=useState('All'),[count,more]=useState(6),[error,setError]=useState('');
 const matches=a=>filter==='All'||a.tickers.includes(filter);
 const stories=feed.items.filter(matches),fallback=!stories.length;
 const list=fallback?archive.filter(matches):stories;
 return <Card>
  <View style={s.between}><Heading>Company news</Heading><Button label="Refresh" disabled={feed.status==='Checking'} onPress={feed.refresh}/></View>
  <T style={s.muted}>{feed.status}{feed.checked?' · Last success '+new Date(feed.checked).toLocaleString():''}</T>
  <T style={s.muted}>TickerTick · Checks every 5 min while active. Reporting can be delayed. Simulated prices are independent.</T>
  <View style={s.wrap}>{['All',...symbols].map(id=><Button key={id} label={id} active={id===filter} onPress={()=>{select(id);more(6)}}/>)}</View>
  <Label>{fallback?'Archive · December 2026':feed.status==='Feed unavailable'?'Saved stories · past 7 days':'Past 7 days · newest first'}</Label>
  {list.slice(0,count).map(a=><Pressable key={a.url} accessibilityRole="link" onPress={()=>Linking.openURL(a.url).catch(()=>setError('Could not open this article.'))} style={s.inset}>
   <Label>{a.tickers.join(' · ')} · {a.dateOnly?a.time&&new Date(a.time).toISOString().slice(0,10):new Date(a.time).toLocaleString()}</Label>
   <T style={s.strong}>{a.title}</T><Text style={{color:'#c8f879'}}>{a.site||new URL(a.url).hostname} ↗</Text>
  </Pressable>)}
  {error!==''&&<T>{error}</T>}
  {count<list.length&&<Button label="More stories" onPress={()=>more(count+6)}/>}
 </Card>
}
