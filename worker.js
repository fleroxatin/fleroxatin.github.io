'use strict';
importScripts('rules.js','engine.js');
self.onmessage=({data:{id,state,options}})=>{
  const analysis=Engine.search(state,options);
  self.postMessage({id,analysis});
};
