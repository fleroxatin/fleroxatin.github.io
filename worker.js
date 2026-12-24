'use strict';
importScripts('rules.js?v=11','engine.js?v=11');
self.onmessage=({data:{id,state,options}})=>{
  const analysis=Engine.search(state,options);
  self.postMessage({id,analysis});
};
