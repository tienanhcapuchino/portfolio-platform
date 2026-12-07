/**
 * The script that hides the dock while the visitor scrolls down and shows it again on the way up
 * (FR5.2). It is a string because it runs inline, before React is ready, with the nonce of the
 * request (the same way as `BOOT_SCRIPT`); the content security policy is not loosened for it.
 *
 * How it behaves, in the words of `functional-spec.md` (Workflow 1):
 * - It does nothing when the page loads. It sets no attribute until an event arrives, so it cannot
 *   disagree with the markup React hydrates; without scripts the dock is always shown.
 * - It listens to `scroll` (passive), `focusin` and `change` of `prefers-reduced-motion`.
 * - The dock is looked up inside each handler, not once: the script does not depend on the order
 *   in which the dock and the script reach the page, and a dock that does not exist is skipped.
 * - Scrolling down by 8 px or more in one direction hides the dock (`data-hidden` and `inert`, so
 *   it takes no Tab and is not read out); scrolling up by 8 px or more shows it. Changing direction
 *   restarts the count.
 * - It is shown, and stays shown: near the top (less than the height of the dock), at the bottom of
 *   the page (2 px of leeway for rounding), while the focus is inside it, when the focus moves into
 *   it or onto the footer, and whenever the visitor asks for reduced motion (also when the setting
 *   changes while the page is open).
 * - Every step is inside try/catch: a missing API leaves the dock shown, never a broken page.
 */
export const DOCK_SCRIPT = `(function(){
var THRESHOLD=8,LEEWAY=2,SELECTOR='[data-testid="site-header"]';
var last=0,sum=0,hidden=false,query=null;
try{last=window.scrollY||0;}catch(e){}
try{query=window.matchMedia('(prefers-reduced-motion: reduce)');}catch(e){}
function dock(){try{return document.querySelector(SELECTOR);}catch(e){return null;}}
function reduced(){try{return !!(query&&query.matches);}catch(e){return false;}}
function show(d){try{d.removeAttribute('data-hidden');d.removeAttribute('inert');}catch(e){}hidden=false;sum=0;}
function hide(d){try{d.setAttribute('data-hidden','');d.setAttribute('inert','');hidden=true;}catch(e){}}
function onScroll(){try{
var d=dock();if(!d){return;}
var y=window.scrollY||0,delta=y-last;last=y;
if(reduced()){if(hidden){show(d);}return;}
var top=y<(d.offsetHeight||0);
var bottom=y+window.innerHeight>=document.documentElement.scrollHeight-LEEWAY;
if(top||bottom){if(hidden){show(d);}sum=0;return;}
if(delta===0){return;}
if(sum!==0&&(delta>0)!==(sum>0)){sum=0;}
sum+=delta;
if(sum>=THRESHOLD&&!hidden){if(!d.contains(document.activeElement)){hide(d);}}
else if(sum<=-THRESHOLD&&hidden){show(d);}
}catch(e){}}
function onFocus(event){try{
var d=dock();if(!d){return;}
var t=event.target;
if(d.contains(t)||(t&&t.closest&&t.closest('[data-testid="site-footer"]'))){show(d);}
}catch(e){}}
function onMotion(){try{if(reduced()){var d=dock();if(d){show(d);}}}catch(e){}}
try{window.addEventListener('scroll',onScroll,{passive:true});}catch(e){}
try{document.addEventListener('focusin',onFocus);}catch(e){}
try{if(query){if(query.addEventListener){query.addEventListener('change',onMotion);}else if(query.addListener){query.addListener(onMotion);}}}catch(e){}
})();`;
