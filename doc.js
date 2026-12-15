/* Shared document schema for 习惯本 and 知识区. */
var HabitDoc = (function(){
function cloneState(o){return JSON.parse(JSON.stringify(o));}
function stableId(prefix, text){
  var s=prefix+'\n'+String(text||''), h=2166136261;
  for(var i=0;i<s.length;i++){h^=s.charCodeAt(i); h=Math.imul(h,16777619);}
  return prefix+'-'+(h>>>0).toString(36);
}
function toDoc(st){
  var doc={schemaVersion:2, app:'habitbook', habits:[], logs:[], scorecards:[], reviews:[], identity:{statement:'', statementAt:'', items:[]}, energyCells:[], energyAlloc:[], shelf:{cards:[], feynman:[], thoughts:[]}, knowledge:{cards:[], feynman:[], thoughts:[], projects:[], answers:[]}};
  (st.habits||[]).forEach(function(h){var o=cloneState(h); o.updatedAt=o.updatedAt||''; o.deletedAt=o.deletedAt||null; doc.habits.push(o);});
  Object.keys(st.logs||{}).sort().forEach(function(day){
    Object.keys(st.logs[day]||{}).sort().forEach(function(hid){
      var v=st.logs[day][hid]; if(!v)return;
      var status=typeof v==='string'?v:(v.deletedAt?'':(v.status||''));
      var deletedAt=typeof v==='string'?null:(v.deletedAt||null);
      var updatedAt=typeof v==='string'?(day+'T12:00:00.000Z'):(v.updatedAt||'');
      if(!status&&!deletedAt)return;
      doc.logs.push({id:day+'|'+hid, day:day, habitId:hid, status:status, updatedAt:updatedAt, deletedAt:deletedAt});
    });
  });
  (st.scorecards||[]).forEach(function(sc){doc.scorecards.push(cloneState(sc));});
  Object.keys(st.reviews||{}).sort().forEach(function(wk){
    var rv=st.reviews[wk]; if(!rv)return;
    var has=rv.deletedAt||rv.diag;
    Object.keys(rv.answers||{}).forEach(function(k){if(rv.answers[k])has=1;});
    if(!has)return;
    doc.reviews.push({id:wk, week:wk, answers:rv.answers||{}, answerAt:rv.answerAt||{}, diag:rv.diag||'', diagAt:rv.diagAt||'', updated:rv.updated||'', updatedAt:rv.updatedAt||'', deletedAt:rv.deletedAt||null});
  });
  var idn=st.identity||{};
  doc.identity={statement:idn.statement||'', statementAt:idn.statementAt||'', items:(idn.itemRecs||[]).map(function(r){return {id:r.id, text:r.text, updatedAt:r.updatedAt||'', deletedAt:r.deletedAt||null};})};
  var weeks=(st.energy&&st.energy.weeks)||{};
  Object.keys(weeks).sort().forEach(function(wk){
    var w=weeks[wk];
    Object.keys(w.cells||{}).sort().forEach(function(k){
      var c=w.cells[k]; if(!c)return;
      if(!c.e&&!c.w&&!c.deletedAt)return;
      doc.energyCells.push({id:wk+'|'+k, week:wk, slot:k, w:c.w||'', e:c.e||'', updatedAt:c.updatedAt||'', deletedAt:c.deletedAt||null});
    });
    var a=w.alloc||{}, at=a.at||{};
    ['main','occupy','wantBest','wantRest'].forEach(function(f){
      if((a[f]||'')===''&&!at[f])return;
      doc.energyAlloc.push({id:wk+'|'+f, week:wk, field:f, text:a[f]||'', updatedAt:at[f]||''});
    });
  });
  var kn=st.knowledge||{};
  ['cards','feynman','thoughts'].forEach(function(kind){
    var rows=(kn[kind]&&kn[kind].length)?kn[kind]:((st.shelf&&st.shelf[kind])||[]);
    rows.forEach(function(r){var o=cloneState(r); o.updatedAt=o.updatedAt||''; o.deletedAt=o.deletedAt||null; doc.knowledge[kind].push(o); doc.shelf[kind].push(o);});
  });
  (kn.projects||[]).forEach(function(r){var o=cloneState(r); o.updatedAt=o.updatedAt||''; o.deletedAt=o.deletedAt||null; doc.knowledge.projects.push(o);});
  (kn.answers||[]).forEach(function(r){var o=cloneState(r); o.updatedAt=o.updatedAt||''; o.deletedAt=o.deletedAt||null; doc.knowledge.answers.push(o);});
  return doc;
}
function fromDoc(doc){
  var st={app:'habitbook',version:1,habits:[],logs:{},scorecards:[],reviews:{},identity:{statement:'',items:[],statementAt:'',itemRecs:[]},settings:{},energy:{weeks:{}},shelf:{cards:[],feynman:[],thoughts:[],draft:{}},knowledge:{cards:[],feynman:[],thoughts:[],projects:[],answers:[],draft:{}}};
  st.habits=Array.isArray(doc.habits)?doc.habits.map(function(h){return cloneState(h);}):[];
  st.logs={};
  (doc.logs||[]).forEach(function(r){
    if(!r||!r.day||!r.habitId)return;
    if(!st.logs[r.day])st.logs[r.day]={};
    st.logs[r.day][r.habitId]={status:r.deletedAt?'':(r.status||''), updatedAt:r.updatedAt||'', deletedAt:r.deletedAt||null};
  });
  st.scorecards=Array.isArray(doc.scorecards)?doc.scorecards.map(cloneState):[];
  st.reviews={};
  (doc.reviews||[]).forEach(function(rv){
    var wk=rv.week||rv.id; if(!wk)return;
    st.reviews[wk]={answers:rv.answers||{}, answerAt:rv.answerAt||{}, diag:rv.diag||'', diagAt:rv.diagAt||'', updated:rv.updated||'', updatedAt:rv.updatedAt||'', deletedAt:rv.deletedAt||null};
  });
  var idn=doc.identity||{};
  st.identity.statement=idn.statement||'';
  st.identity.statementAt=idn.statementAt||'';
  st.identity.itemRecs=Array.isArray(idn.items)?idn.items.map(function(r){return {id:String(r.id||stableId('item',r.text||'')), text:String(r.text||''), updatedAt:r.updatedAt||'', deletedAt:r.deletedAt||null};}):[];
  st.identity.items=st.identity.itemRecs.filter(function(r){return !r.deletedAt&&r.text;}).map(function(r){return r.text;});
  st.energy={weeks:{}};
  (doc.energyCells||[]).forEach(function(c){
    if(!c.week||!c.slot)return;
    if(!st.energy.weeks[c.week])st.energy.weeks[c.week]={cells:{},alloc:{main:'',occupy:'',wantBest:'',wantRest:'',at:{}}};
    st.energy.weeks[c.week].cells[c.slot]={w:c.w||'', e:c.e||'', updatedAt:c.updatedAt||'', deletedAt:c.deletedAt||null};
  });
  (doc.energyAlloc||[]).forEach(function(a){
    if(!a.week||!a.field)return;
    if(!st.energy.weeks[a.week])st.energy.weeks[a.week]={cells:{},alloc:{main:'',occupy:'',wantBest:'',wantRest:'',at:{}}};
    var w=st.energy.weeks[a.week];
    if(!w.alloc.at)w.alloc.at={};
    w.alloc[a.field]=a.text||'';
    w.alloc.at[a.field]=a.updatedAt||'';
  });
  var kn=doc.knowledge||{}, sh=doc.shelf||{};
  function both(a,b){var ids={}, out=[]; function add(list){(list||[]).forEach(function(r){if(r&&r.id&&!ids[r.id]){ids[r.id]=1; out.push(cloneState(r));}});} add(a); add(b); return out;}
  st.knowledge={cards:both(kn.cards, sh.cards), feynman:both(kn.feynman, sh.feynman), thoughts:both(kn.thoughts, sh.thoughts), projects:(kn.projects||[]).map(cloneState), answers:(kn.answers||[]).map(cloneState), draft:{}};
  st.shelf.cards=st.knowledge.cards.map(cloneState);
  st.shelf.feynman=st.knowledge.feynman.map(cloneState);
  st.shelf.thoughts=st.knowledge.thoughts.map(cloneState);
  return st;
}
function timeOf(r){return (r&&(r.updatedAt||r.deletedAt))||'';}
function prefer(a,b){
  if(!a)return b?cloneState(b):b;
  if(!b)return cloneState(a);
  var ta=timeOf(a), tb=timeOf(b);
  if(ta>tb)return cloneState(a);
  if(tb>ta)return cloneState(b);
  if(!!a.deletedAt!==!!b.deletedAt)return cloneState(a.deletedAt?a:b);
  return JSON.stringify(a)>=JSON.stringify(b)?cloneState(a):cloneState(b);
}
function mergeList(a,b){
  var map={};
  (a||[]).forEach(function(r){if(r&&r.id)map[r.id]=r;});
  (b||[]).forEach(function(r){if(!r||!r.id)return; map[r.id]=map[r.id]?prefer(map[r.id], r):r;});
  return Object.keys(map).map(function(k){return prefer(map[k], null);});
}
function mergeScorecards(a,b){
  var map={};
  (a||[]).forEach(function(sc){if(sc&&sc.id)map[sc.id]=sc;});
  (b||[]).forEach(function(sc){
    if(!sc||!sc.id)return;
    if(!map[sc.id]){map[sc.id]=sc; return;}
    var win=prefer(map[sc.id], sc);
    win.rows=mergeList(map[sc.id].rows, sc.rows);
    map[sc.id]=win;
  });
  return Object.keys(map).map(function(k){return map[k];});
}
function mergeReviews(a,b){
  var out=[], keys={};
  (a||[]).forEach(function(r){keys[r.id||r.week]=r;});
  var other={}; (b||[]).forEach(function(r){other[r.id||r.week]=r;});
  Object.keys(keys).forEach(function(k){if(!other[k])other[k]=null;});
  Object.keys(other).forEach(function(k){
    var A=keys[k], B=other[k];
    if(!A){out.push(cloneState(B)); return;}
    if(!B){out.push(cloneState(A)); return;}
    var answers={}, answerAt={};
    var ak={}; Object.keys(A.answers||{}).concat(Object.keys(B.answers||{})).forEach(function(x){ak[x]=1;});
    Object.keys(ak).forEach(function(x){
      var ta=(A.answerAt&&A.answerAt[x])||A.updatedAt||'';
      var tb=(B.answerAt&&B.answerAt[x])||B.updatedAt||'';
      if(ta>=tb){if((A.answers||{})[x]!=null){answers[x]=A.answers[x]; answerAt[x]=ta;}}
      else if((B.answers||{})[x]!=null){answers[x]=B.answers[x]; answerAt[x]=tb;}
    });
    var da=A.diagAt||A.updatedAt||'', db=B.diagAt||B.updatedAt||'';
    var diag=da>=db?(A.diag||''):(B.diag||''), diagAt=da>=db?da:db;
    var del= (A.deletedAt||'')>(B.deletedAt||'')?(A.deletedAt||''):(B.deletedAt||'');
    var contentT=[diagAt].concat(Object.keys(answerAt).map(function(x){return answerAt[x]||'';})).sort().pop()||'';
    out.push({id:k, week:A.week||B.week||k, answers:answers, answerAt:answerAt, diag:diag, diagAt:diagAt, updated:(A.updated||'')>(B.updated||'')?A.updated:B.updated, updatedAt:[contentT, A.updatedAt||'', B.updatedAt||'', del].sort().pop()||'', deletedAt:del&&del>=contentT?del:null});
  });
  return out;
}
function mergeIdentity(a,b){
  a=a||{statement:'',statementAt:'',items:[]}; b=b||{statement:'',statementAt:'',items:[]};
  var statement=(a.statementAt||'')>=(b.statementAt||'')?a.statement:b.statement;
  var statementAt=(a.statementAt||'')>=(b.statementAt||'')?a.statementAt:b.statementAt;
  return {statement:statement||'', statementAt:statementAt||'', items:mergeList(a.items, b.items)};
}
function mergeProjects(a,b){
  function one(x,y){
    if(!x)return y; if(!y)return x;
    var win=prefer(x,y);
    ['tasks','drills','quizzes','feedback'].forEach(function(k){win[k]=mergeList(x[k], y[k]);});
    return win;
  }
  var map={};
  (a||[]).forEach(function(p){if(p&&p.id)map[p.id]=p;});
  (b||[]).forEach(function(p){if(p&&p.id)map[p.id]=map[p.id]?one(map[p.id],p):p;});
  return Object.keys(map).map(function(k){return map[k];});
}
function mergeDocs(localDoc, remoteDoc){
  remoteDoc=remoteDoc||{};
  return {
    schemaVersion:2,
    app:'habitbook',
    habits:mergeList(localDoc.habits, remoteDoc.habits),
    logs:mergeList(localDoc.logs, remoteDoc.logs),
    scorecards:mergeScorecards(localDoc.scorecards, remoteDoc.scorecards),
    reviews:mergeReviews(localDoc.reviews, remoteDoc.reviews),
    identity:mergeIdentity(localDoc.identity, remoteDoc.identity),
    energyCells:mergeList(localDoc.energyCells, remoteDoc.energyCells),
    energyAlloc:mergeList(localDoc.energyAlloc, remoteDoc.energyAlloc),
    knowledge:(function(){
      function cat(kind){
        return mergeList(mergeList(localDoc.knowledge&&localDoc.knowledge[kind], remoteDoc.knowledge&&remoteDoc.knowledge[kind]), mergeList(localDoc.shelf&&localDoc.shelf[kind], remoteDoc.shelf&&remoteDoc.shelf[kind]));
      }
      return {cards:cat('cards'), feynman:cat('feynman'), thoughts:cat('thoughts'), projects:mergeProjects(localDoc.knowledge&&localDoc.knowledge.projects, remoteDoc.knowledge&&remoteDoc.knowledge.projects), answers:mergeList(localDoc.knowledge&&localDoc.knowledge.answers, remoteDoc.knowledge&&remoteDoc.knowledge.answers)};
    })(),
    shelf:(function(){
      function cat(kind){
        return mergeList(mergeList(localDoc.knowledge&&localDoc.knowledge[kind], remoteDoc.knowledge&&remoteDoc.knowledge[kind]), mergeList(localDoc.shelf&&localDoc.shelf[kind], remoteDoc.shelf&&remoteDoc.shelf[kind]));
      }
      return {cards:cat('cards'), feynman:cat('feynman'), thoughts:cat('thoughts')};
    })()
  };
}


return {toDoc:toDoc, fromDoc:fromDoc, mergeDocs:mergeDocs};
})();
