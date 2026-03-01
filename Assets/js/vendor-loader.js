// Lightweight vendor loader
// Provides: window.vendorLoader.loadChart() -> Promise that resolves when Chart.js is available
(function(){
  'use strict';
  if(window.vendorLoader) return;
  window.vendorLoader = {};

  window.vendorLoader.loadChart = function(){
    if(window.Chart) return Promise.resolve(window.Chart);
    if(window._vendorChartLoading) return window._vendorChartLoading;

    window._vendorChartLoading = new Promise(function(resolve, reject){
      var localPath = '../Assets/vendor/chart.min.js';
      var cdnPath = 'https://cdn.jsdelivr.net/npm/chart.js';

      function tryLoad(src, onSuccess, onFail){
        var s = document.createElement('script');
        s.src = src;
        s.async = false;
        s.onload = function(){ onSuccess(); };
        s.onerror = function(){ onFail(); };
        document.head.appendChild(s);
      }

      // Try local first, fall back to CDN
      tryLoad(localPath, function(){
        if(window.Chart) return resolve(window.Chart);
        // if script loaded but Chart not present, try CDN
        tryLoad(cdnPath, function(){ if(window.Chart) return resolve(window.Chart); reject(new Error('Chart loaded but Chart global not found')); }, function(){ reject(new Error('Failed to load Chart.js from CDN')); });
      }, function(){
        // local failed, try CDN
        tryLoad(cdnPath, function(){ if(window.Chart) return resolve(window.Chart); reject(new Error('Chart loaded but Chart global not found')); }, function(){ reject(new Error('Failed to load Chart.js from CDN')); });
      });
    });

    return window._vendorChartLoading;
  };
})();
