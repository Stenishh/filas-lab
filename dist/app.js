const $=id=>document.getElementById(id),engine=QueueEngine;
const models=[['MM1','M/M/1','Um servidor, capacidade e população ilimitadas.'],['MMs','M/M/s > 1','Vários servidores em paralelo, capacidade ilimitada.'],['MM1K','M/M/1/K','Um servidor e capacidade total K. Chegadas com o sistema cheio são recusadas.'],['MMsK','M/M/s/K (s ≥ 1)','Um ou mais servidores e capacidade total K, incluindo o atendimento.'],['MM1N','M/M/1/N','Um servidor e população finita N de clientes.'],['MMsN','M/M/s > 1/N','Vários servidores e população finita N de clientes.'],['MG1','M/G/1','Um servidor e atendimento com distribuição geral.'],['PRIORITY','Prioridades','Classes com ou sem interrupção do atendimento.']];
const units={hora:3600,minuto:60,segundo:1,dia:86400,mes:2592000};
const fields={
 lambda:['Taxa de chegada','λ','rate'],mu:['Taxa de atendimento por servidor','μ','rate'],tmc:['Tempo médio entre chegadas','TMC = 1/λ','time'],tms:['Tempo médio de atendimento','TMS = 1/μ','time'],
 L:['Clientes no sistema','L = E(q)','count'],Lq:['Clientes aguardando na fila','Lq = E(w)','count'],W:['Tempo médio no sistema','W = E(tq)','time'],Wq:['Espera média na fila','Wq = E(tw)','time'],rho:['Ocupação média por servidor','λef/(sμ)','percent'],p0:['Probabilidade de sistema vazio','P₀','percent'],
 load:['Razão de taxas · ρ no formulário','λ/μ','number'],U:['Probabilidade de sistema ocupado','U = 1 − P₀','percent'],effective:['Taxa efetiva de chegada','λef','rate'],busy:['Clientes em atendimento','E(S)','count'],block:['Probabilidade de bloqueio','Pbloqueio','percent'],wait:['Probabilidade de esperar ao entrar','Pespera','percent'],
 cv:['Coeficiente de variação','CV = σ/E(ts)','number'],sd:['Desvio padrão do atendimento','σ','time'],variance:['Variância do atendimento','σ²','squared'],second:['Segundo momento do atendimento','E[ts²]','squared']};
let model=null,timer,epoch=0,observed={},last=null;
const unitName=()=> $('unit').value==='mes'?'mês':$('unit').value;
const f=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:5,maximumFractionDigits:5}),pct=n=>(n*100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%',time=n=>f(n)+' '+($('unit').value==='mes'?(Math.abs(n-1)<1e-8?'mês':'meses'):unitName()+(Math.abs(n-1)<1e-8?'':'s'));
const options=selected=>Object.keys(units).map(u=>`<option value="${u}" ${u===selected?'selected':''}>${u==='mes'?'Mês (30 dias)':u[0].toUpperCase()+u.slice(1)}</option>`).join('');
function field(key){const [label,symbol,type]=fields[key];const unit=['time','rate','squared'].includes(type)?`<label class="sr" for="${key}-unit">Unidade de ${label}</label><select id="${key}-unit" data-unit="${key}" aria-label="Unidade de ${label}">${options('hora')}</select>`:`<span class="field-suffix">${type==='percent'?'%':type==='count'?'clientes':'sem unidade'}</span>`;return `<div class="data-field"><label for="${key}">${label}<small>${symbol}</small></label><div class="value-unit"><input id="${key}" data-key="${key}" inputmode="decimal" autocomplete="off" placeholder="Não informado">${unit}</div>${type==='rate'?'<span class="unit-hint">clientes por unidade de tempo</span>':type==='squared'?'<span class="unit-hint">unidade de tempo ao quadrado</span>':''}</div>`;}
function buildFields(){
 $('priority-fields').hidden=model!=='PRIORITY';
 for(const el of $('form').querySelectorAll('.data-group,.extra-details,.count-details,.known-details'))el.hidden=model==='PRIORITY';
 if(model==='PRIORITY'){buildPriorityFields();return;}
 $('basic-fields').innerHTML=['lambda','mu','tmc','tms'].map(field).join('');
 $('measure-fields').innerHTML=['L','Lq','W','Wq','rho','p0'].map(field).join('');
 $('variance-fields').innerHTML=field('cv')+'<details class="variance-details"><summary>Usar desvio padrão, variância ou segundo momento</summary><div class="field-grid">'+['sd','variance','second'].map(field).join('')+'</div></details>';
 $('extra-fields').innerHTML=['load','U','effective','busy',...(model.endsWith('K')?['block']:[]),'wait'].map(field).join('');
 $('count-fields').innerHTML=['arrival','service'].map(key=>`<div class="observation"><h3>${key==='arrival'?'Chegadas observadas'+(model.endsWith('N')?' por cliente fora do sistema':''):'Atendimentos observados por servidor'}</h3><div class="field-grid"><div><label for="${key}-count">Quantidade de clientes</label><input id="${key}-count" inputmode="decimal" placeholder="Não informado"></div><div><label for="${key}-period">Duração do intervalo</label><div class="value-unit"><input id="${key}-period" inputmode="decimal" placeholder="Não informado"><select id="${key}-period-unit" aria-label="Unidade do intervalo de ${key==='arrival'?'chegadas':'atendimentos'}">${options('hora')}</select></div></div></div></div>`).join('');
}
function route(){
 clearTimeout(timer);epoch++;const key=decodeURIComponent(location.hash.replace(/^#\/?/,''));const chosen=models.find(x=>key==='modelo/'+x[0]);
 $('choose-page').hidden=!!chosen;$('calculator-page').hidden=!chosen;$('example').hidden=!chosen;$('print').hidden=!chosen;
 if(!chosen){model=null;document.title='Teoria das Filas — Escolha o modelo';return;}
 if(model!==chosen[0]){model=chosen[0];$('form').reset();buildFields();$('s-wrap').hidden=!(model.includes('s')||model==='PRIORITY');$('cap-wrap').hidden=!/[KN]$/.test(model);$('capacity-tips').hidden=!model.endsWith('K');$('cap-label').textContent=model.endsWith('N')?'População finita · N':'Capacidade total · K';$('source-note').hidden=!model.endsWith('N');$('variability').hidden=model!=='MG1';}
 $('model-title').textContent=chosen[1];$('description').textContent=chosen[2];document.title=chosen[1]+' — Teoria das Filas';resetResults();$('model-title').focus({preventScroll:true});window.scrollTo(0,0);run();
}
function value(id){const raw=$(id).value.trim();if(raw==='')return undefined;const n=Number(raw.replace(',','.'));if(!Number.isFinite(n))throw Error('Preencha '+($(id).labels?.[0]?.textContent||id)+' com um número válido, usando vírgula ou ponto decimal.');return n;}
function syncMGService(){
 if(model!=='MG1')return;
 const kind=$('mg-service').value;
 $('cv').readOnly=kind!=='general';
 if(kind!=='general')$('cv').value=kind==='exponential'?'1':'0';
 $('mg-service-note').textContent=kind==='exponential'?'Atendimento exponencial: CV = 1 automaticamente, pois o desvio padrão é igual à média.':kind==='constant'?'Atendimento constante: CV = 0 automaticamente, pois não há variação no tempo de atendimento.':'Informe CV, desvio padrão, variância ou segundo momento se o exercício fornecer esses dados.';
}
function collect(){
 syncMGService();
 const outputSeconds=units[$('unit').value],data={};
 function add(key,n,source){if(n===undefined)return;if(data[key]!==undefined&&Math.abs(n-data[key])>1e-7+.005*Math.max(Math.abs(n),Math.abs(data[key])))throw Error('Dados incompatíveis: '+source+' não corresponde a '+QueueSolver.names[key]+'. Confira os valores e as unidades.');if(data[key]===undefined)data[key]=n;}
 for(const el of $('form').querySelectorAll('[data-key]')){const key=el.dataset.key;if(['cv','sd','variance','second'].includes(key)&&model!=='MG1')continue;let n=value(key);if(n===undefined)continue;if(n<0)throw Error('O campo '+fields[key][0]+' não pode ser negativo.');const type=fields[key][2],factor=$(key+'-unit')?units[$(key+'-unit').value]/outputSeconds:1;
 if(type==='percent')n/=100;if(type==='rate')n/=factor;if(type==='time')n*=factor;if(type==='squared')n*=factor*factor;
 if(key==='tmc'||key==='tms'){if(n<=0)throw Error('Os tempos médios entre chegadas e de atendimento devem ser maiores que zero.');add(key==='tmc'?'lambda':'mu',1/n,fields[key][0]);}else add(key,n,fields[key][0]);}
 for(const key of ['arrival','service']){const n=value(key+'-count'),period=value(key+'-period');if(n===undefined&&period===undefined)continue;if(n===undefined||period===undefined)throw Error('Para usar uma contagem, informe a quantidade e a duração do intervalo.');if(n<=0||period<=0)throw Error('A contagem e a duração do intervalo devem ser maiores que zero.');add(key==='arrival'?'lambda':'mu',n/period*outputSeconds/units[$(key+'-period-unit').value],key==='arrival'?'Contagem de chegadas':'Contagem de atendimentos');}
 return data;
}
function resetResults(){last=null;$('output').innerHTML=mainMeasures({});$('error').hidden=true;$('status').textContent='Aguardando dados';$('feedback').textContent='Os campos começam vazios. Preencha os dados conhecidos para ver o que já pode ser calculado.';}
function run(){
 if(!model)return;try{$('month-note').hidden=![...$('form').querySelectorAll('select')].some(el=>el.value==='mes');if(model==='PRIORITY'){runPriority();return;}observed=collect();const config={model,s:model.includes('s')?value('s'):1};if(model.endsWith('K'))config.K=value('cap');if(model.endsWith('N'))config.N=value('cap');
 if((model.includes('s')&&config.s===undefined)||(/[KN]$/.test(model)&&value('cap')===undefined)){$('output').innerHTML='';$('error').hidden=true;$('status').textContent='Defina o sistema';$('feedback').textContent='Informe '+[model.includes('s')?'o número de servidores s':null,model.endsWith('K')?'a capacidade total K':model.endsWith('N')?'a população N':null].filter(Boolean).join(' e ')+'. Depois, preencha os dados que conhece.';last=null;return;}
 if(!Object.keys(observed).length){resetResults();return;}
 const solution=QueueSolver.solve(config,observed);last={solution,config};$('error').hidden=true;$('status').textContent=solution.kind==='complete'?'Cálculo completo':'Cálculo parcial';$('feedback').textContent=solution.kind==='complete'?'Os dados preenchidos foram suficientes para calcular o sistema.':solution.message;render(solution,config);
 }catch(e){last=null;$('output').innerHTML='';$('feedback').textContent='';$('status').textContent='Confira os dados';$('error').textContent=e.message;$('error').hidden=false;}
}
function timeEquivalents(n){return n===undefined?undefined:`${f(n*units[$('unit').value]/3600)} horas = ${f(n*units[$('unit').value]/60)} minutos`;}
function metricGrid(items,label='Resultados'){
 return `<div class="main-measures" aria-label="${label}">${items.map(({symbol,label,value,unit,description,decimal,equivalents})=>`<div class="main-measure"><div class="measure-label"><span>${symbol}</span>${label}</div><strong>${value}</strong><span class="measure-unit">${unit}</span>${decimal!==undefined?`<small>Decimal: ${decimal}</small>`:''}${equivalents!==undefined?`<small>${equivalents}</small>`:''}${description?`<small>${description}</small>`:''}</div>`).join('')}</div>`;
}
function measures(v,definitions,label='Resultados'){
 const items=definitions.filter(([key])=>v[key]!==undefined&&v[key]!==null).map(([key,label,symbol,type,description])=>{
  const n=v[key],unit=type==='percent'?'%':type==='time'?time(n).slice(f(n).length).trim():type==='rate'?'clientes /'+unitName():type==='squared'?unitName()+'²':type==='count'?'clientes':'sem unidade';
  return {symbol,label,value:type==='percent'?pct(n).slice(0,-1):f(n),unit,decimal:type==='percent'?f(n):undefined,equivalents:type==='time'?timeEquivalents(n):undefined,description:description??(observed[key]!==undefined?'Informado':'Calculado')};
 });
 return items.length?metricGrid(items,label):'';
}
function mainMeasures(v){
 const definitions=[['L','No sistema','Clientes no sistema'],['Lq','Na fila','Clientes aguardando'],['W','Tempo no sistema','Inclui espera e atendimento'],['Wq','Tempo na fila','Antes do atendimento']];
 return metricGrid(definitions.map(([key,label,description])=>{
  const n=v[key],pending=n===undefined;
  return {symbol:key,label,value:pending?'—':f(n),unit:pending?'Aguardando dados':key.startsWith('W')?time(n).slice(f(n).length).trim():'clientes',equivalents:key.startsWith('W')?timeEquivalents(n):undefined,description};
 }),'Medidas principais');
}
function render(solution,config){const v=solution.values,complete=solution.kind==='complete';
 const definitions=[['lambda','Taxa de chegada','λ','rate'],['mu','Atendimento por servidor','μ','rate'],['effective','Taxa efetiva de chegada','λef','rate'],['L','Clientes no sistema','L = E(q)','count'],['Lq','Clientes aguardando na fila','Lq = E(w)','count'],['busy','Clientes em atendimento','E(S)','count'],['W','Tempo médio no sistema','W = E(tq)','time'],['Wq','Espera média na fila','Wq = E(tw)','time'],['load','Razão λ/μ · ρ no formulário','λ/μ','number'],['rho','Ocupação média por servidor','λef/(sμ)','percent'],['U','Sistema ocupado','U = 1 − P₀','percent'],['p0','Sistema vazio','P₀','percent'],['block','Probabilidade de bloqueio','Pbloqueio','percent'],['wait','Chance de esperar ao entrar','Pespera','percent'],...(model==='MG1'?[['cv','Coeficiente de variação','CV','number'],['sd','Desvio padrão do atendimento','σ','time'],['variance','Variância do atendimento','σ²','squared'],['second','Segundo momento do atendimento','E[ts²]','squared']]:[])];
 const extra=measures(v,definitions.filter(([key])=>!['L','Lq','W','Wq'].includes(key)),'Taxas, ocupação e outras medidas');
 const durations=measures({service:v.mu?1/v.mu:undefined,arrival:v.lambda?1/v.lambda:undefined},[['service','Atendimento médio','1/μ','time','Tempo de serviço por cliente'],['arrival','Entre chegadas','1/λ','time',model.endsWith('N')?'Por cliente fora do sistema':'Intervalo médio entre chegadas']]);
 const population=complete&&model.endsWith('N')?'<h3 class="result-group-title">População e disponibilidade</h3>'+measures({operating:config.N-v.L,availability:1-v.L/config.N,idle:1-v.rho,allIdle:v.p0},[['operating','Em operação','N − L','count'],['availability','Disponibilidade individual','A','percent'],['idle','Ociosidade por servidor','1 − ρ','percent'],['allIdle','Todos ociosos','P₀','percent']]):'';
 $('output').innerHTML=`${mainMeasures(v)}${extra?`<h3 class="result-group-title">Taxas, ocupação e outras medidas</h3>${extra}`:''}${durations?`<h3 class="result-group-title">Tempos médios</h3>${durations}`:''}${population}${solution.steps.length?`<details><summary>Como os dados foram relacionados</summary><ol>${solution.steps.map(x=>'<li>'+x+'</li>').join('')}</ol></details>`:''}`;
 if(complete&&v.probs)probabilities(v,config);
 if(complete&&(model==='MM1'||model==='MMs')){tails(v);poissonQueries(v);}
 if(complete&&model.endsWith('K'))$('output').insertAdjacentHTML('beforeend','<h3 class="result-group-title">Capacidade e bloqueio</h3>'+measures({rejected:v.lambda*v.block,occupied:v.U,full:v.block},[['rejected','Chegadas recusadas','λ × PK','rate'],['occupied','Sistema ocupado','U','percent'],['full','Sistema cheio','PK','percent']]));
 if(model==='MG1'){$('output').insertAdjacentHTML('beforeend','<p class="hint">Em M/G/1, média e variância não determinam toda a distribuição P(n). A chance de esperar é igual à ocupação do servidor.</p>');}
}
function probabilities(r,config){
 const box=document.createElement('section');box.innerHTML='<h3 class="result-group-title">Consultar probabilidade P(n)</h3><label for="query-n">Número de clientes no sistema · n</label><input id="query-n" inputmode="numeric" value="0"><div id="pn" role="status"></div><p class="hint">P(n) é a probabilidade de haver exatamente n clientes no sistema.</p>';
 box.innerHTML+=`<div class="chart" role="img" aria-label="Probabilidades de zero a ${Math.min(r.probs.length,30)-1} clientes no sistema">${r.probs.slice(0,30).map((p,n)=>`<div class="bar" style="height:${Math.max(.4,p/Math.max(...r.probs)*100)}%" title="P(${n}) = ${pct(p)}"></div>`).join('')}</div><p class="chart-note">Barras: n = 0 a ${Math.min(r.probs.length,30)-1}. ${!/[KN]$/.test(model)?'A tabela mostra um trecho da distribuição infinita.':''}</p><details class="distribution-details"><summary>Ver todos os valores da distribuição</summary><div class="distribution-values">${metricGrid(r.probs.map((p,n)=>({symbol:'P('+n+')',label:n+' clientes',value:pct(p).slice(0,-1),unit:'%',description:'Probabilidade no sistema'})),'Distribuição de clientes')}</div></details>`;$('output').append(box);
 function show(){try{$('pn').innerHTML=measures({prob:engine.probability(r,value('query-n'))},[['prob','Exatamente '+value('query-n')+' clientes','P(n)','percent','Clientes no sistema']]);}catch(e){$('pn').textContent=e.message;}};$('query-n').oninput=show;show();
 countQueries(r);
}
function tails(r){
 const box=document.createElement('details');
 box.innerHTML=`<summary>Probabilidades de exceder um limite</summary><label for="threshold">Limite de clientes · r</label><input id="threshold" inputmode="numeric" value="0"><label for="limit">Tempo</label><div class="value-unit"><input id="limit" inputmode="decimal" value="0"><label class="sr" for="limit-unit">Unidade do limite de tempo</label><select id="limit-unit" aria-label="Unidade do limite de tempo">${options($('unit').value)}</select></div><p class="hint">Ao trocar a unidade, o tempo informado é convertido automaticamente.</p><div id="tails" role="status"></div>`;
 $('output').append(box);
 let previousUnit=$('limit-unit').value;
 const show=()=>{try{
  const duration=value('limit');
  if(duration===undefined)throw Error('Informe o limite de tempo.');
  const converted=duration*units[$('limit-unit').value]/units[$('unit').value];
  const v=engine.tails(r,converted,value('threshold'));
  $('tails').innerHTML=measures(v,[['count','Quantidade acima do limite','P(n > r)','percent'],['system','Tempo no sistema acima do limite','P(W > t)','percent'],['queue','Espera acima do limite','P(Wq > t)','percent']]);
 }catch(e){$('tails').textContent=e.message;}};
 $('limit-unit').onchange=()=>{
  try{const duration=value('limit');if(duration!==undefined)$('limit').value=Number((duration*units[previousUnit]/units[$('limit-unit').value]).toPrecision(15)).toString().replace('.',',');}
  catch(e){$('tails').textContent=e.message;}
  previousUnit=$('limit-unit').value;show();
 };
 $('limit').oninput=show;$('threshold').oninput=show;show();
}
function schedule(){clearTimeout(timer);last=null;$('output').innerHTML='';$('error').hidden=true;$('status').textContent='Atualizando';$('feedback').textContent='Relacionando os dados preenchidos…';const current=++epoch;timer=setTimeout(()=>{if(epoch===current)run();},400);}
function clear(){clearTimeout(timer);epoch++;$('form').reset();if(model==='PRIORITY')buildPriorityFields();resetResults();run();}
function countQueries(r){
 const box=document.createElement('section');box.innerHTML=`<h3 class="result-group-title">Comparar quantidade de clientes</h3><label for="count-scope">Onde contar</label><select id="count-scope"><option value="system">No sistema (fila e atendimento)</option><option value="queue">Somente aguardando na fila</option></select><label for="count-relation">Comparação</label><select id="count-relation"><option value="le">No máximo (≤)</option><option value="lt">Menos de (&lt;)</option><option value="eq">Exatamente (=)</option><option value="ge">Pelo menos (≥)</option><option value="gt">Mais de (&gt;)</option></select><label for="count-limit">Quantidade de clientes</label><input id="count-limit" inputmode="numeric" value="0"><div id="count-answer" role="status"></div>`;$('output').append(box);
 const show=()=>{try{$('count-answer').innerHTML=measures({prob:engine.countProbability(r,value('count-limit'),$('count-relation').value,$('count-scope').value)},[['prob','Probabilidade','P','percent',$('count-scope').value==='queue'?'Clientes aguardando na fila':'Clientes no sistema']]);}catch(e){$('count-answer').textContent=e.message;}};
 box.addEventListener('input',show);box.addEventListener('change',show);show();
}
function poissonQueries(r){
 const box=document.createElement('details');box.innerHTML=`<summary>Contagens de Poisson em um intervalo</summary><label for="poisson-kind">Evento</label><select id="poisson-kind"><option value="arrival">Chegadas</option><option value="service">Atendimentos potenciais por servidor</option></select><label for="poisson-period">Duração · ${unitName()}</label><input id="poisson-period" inputmode="decimal" value="1"><label for="poisson-n">Quantidade exata de eventos</label><input id="poisson-n" inputmode="numeric" value="0"><div id="poisson-answer" role="status"></div><p class="hint">Atendimentos potenciais pressupõem um servidor trabalhando continuamente durante todo o intervalo. Não representam as saídas reais de um servidor que pode ficar ocioso.</p>`;$('output').append(box);
 const show=()=>{try{$('poisson-answer').innerHTML=measures({prob:engine.poisson($('poisson-kind').value==='arrival'?r.lambda:r.mu,value('poisson-period'),value('poisson-n'))},[['prob','Probabilidade','P(X = '+value('poisson-n')+')','percent',$('poisson-kind').value==='arrival'?'Chegadas no intervalo':'Atendimentos potenciais no intervalo']]);}catch(e){$('poisson-answer').textContent=e.message;}};
 box.addEventListener('input',show);box.addEventListener('change',show);show();
}
function buildPriorityFields(){
 $('priority-fields').innerHTML=`<label for="pr-discipline">Disciplina de prioridade</label><select id="pr-discipline"><option value="nonpreemptive">Sem interrupção</option><option value="preemptive">Com interrupção e retomada</option></select><p class="hint">Sem interrupção: quem está em atendimento termina primeiro. Com interrupção: o atendimento de menor prioridade é suspenso e retomado depois.</p><label for="pr-service">Atendimento</label><select id="pr-service"><option value="common">Exponencial · taxa única</option><option value="general">Geral · taxa por classe</option></select><div id="pr-common"><label for="pr-mu">Taxa de atendimento por servidor · μ /<span class="pr-unit">${unitName()}</span></label><input id="pr-mu" inputmode="decimal" placeholder="Não informado"></div><label for="pr-count">Número de classes</label><select id="pr-count">${Array.from({length:9},(_,i)=>`<option value="${i+2}">${i+2}</option>`).join('')}</select><p class="hint">Classe 1 é a maior prioridade. Atendimento geral exige um servidor, sem interrupção, e média e variância por classe. Todas as taxas e variâncias usam a unidade dos resultados; variâncias usam essa unidade ao quadrado.</p><div id="pr-classes"></div>`;
 function rows(){
  const old=[...$('pr-classes').querySelectorAll('input')].map(el=>[el.id,el.value]);
  $('pr-classes').innerHTML=Array.from({length:Number($('pr-count').value)},(_,i)=>`<fieldset class="priority-class"><legend>Classe ${i+1}${i===0?' · maior prioridade':''}</legend><label for="pr-lambda-${i}">Taxa de chegada · λ${i+1}</label><input id="pr-lambda-${i}" inputmode="decimal" placeholder="Não informado"><div class="pr-general" ${$('pr-service').value==='common'?'hidden':''}><label for="pr-mu-${i}">Taxa média de atendimento · μ${i+1}</label><input id="pr-mu-${i}" inputmode="decimal" placeholder="Não informado"><label for="pr-variance-${i}">Variância do atendimento · σ²${i+1}</label><input id="pr-variance-${i}" inputmode="decimal" placeholder="Não informado"></div></fieldset>`).join('');
  for(const [id,val] of old)if($(id))$(id).value=val;
 }
 $('pr-count').addEventListener('change',rows);
 $('pr-service').addEventListener('change',()=>{$('pr-common').hidden=$('pr-service').value!=='common';rows();});rows();
}
function runPriority(){
 for(const el of document.querySelectorAll('.pr-unit'))el.textContent=unitName();
 const general=$('pr-service').value==='general',s=value('s'),mu=general?undefined:value('pr-mu');
 const classes=Array.from({length:Number($('pr-count').value)},(_,i)=>({lambda:value('pr-lambda-'+i),...(general?{mu:value('pr-mu-'+i),variance:value('pr-variance-'+i)}:{})}));
 if(s===undefined||(!general&&mu===undefined)||classes.some(c=>c.lambda===undefined||(general&&(c.mu===undefined||c.variance===undefined)))){
  resetResults();$('status').textContent='Defina as classes';$('feedback').textContent='Informe o número de servidores e as taxas de todas as classes. Para atendimento geral, informe também a variância de cada classe (zero para atendimento constante).';return;
 }
 const r=engine.priorities({classes,s,mu,discipline:$('pr-discipline').value});last={priority:r};$('error').hidden=true;$('status').textContent='Cálculo completo';$('feedback').textContent='Resultados por classe, da maior para a menor prioridade.';
 const slideConvention=r.discipline==='preemptive';let cumulativeLambda=0;
 const displayedClasses=r.classes.map(c=>{cumulativeLambda+=c.lambda;return slideConvention?{...c,cumulativeLambda,L:cumulativeLambda*c.W,Lq:cumulativeLambda*c.Wq}:c;});
 $('output').innerHTML=`<h3 class="result-group-title">Sistema completo</h3>${mainMeasures(r)}${measures(r,[['lambda','Chegadas totais','λ','rate'],['rho','Ocupação por servidor','ρ','percent'],['p0','Sistema vazio','P₀','percent']])}${displayedClasses.map(c=>`<section class="priority-results" aria-label="Resultados da classe ${c.priority}"><h3 class="result-group-title">Classe ${c.priority}${c.priority===1?' · maior prioridade':''}</h3>${slideConvention?`<p class="hint">Convenção dos slides: L e Lq usam λ acumulado = ${f(c.cumulativeLambda)} clientes/${unitName()}. W e Wq são os tempos desta classe.</p>`:''}${mainMeasures(c)}${measures(c,[['lambda','Chegadas da classe','λ'+c.priority,'rate'],['mu','Atendimento da classe','μ'+c.priority,'rate']])}</section>`).join('')}<p class="hint">Com interrupção, Wq inclui períodos em que o atendimento fica suspenso.</p><details><summary>Fórmulas e hipóteses</summary><p>Chegadas independentes de Poisson; capacidade ilimitada; classe 1 tem maior prioridade; FCFS dentro de cada classe.</p><p>${r.discipline==='preemptive'?'Com interrupção e retomada, atendimento exponencial idêntico: cada conjunto acumulado de classes forma um M/M/s. Lk = L(λ₁ + … + λk) − L(λ₁ + … + λk₋₁); Wk = Lk/λk; Wqk = Wk − 1/μ.':'Sem interrupção: Wqk = R / [(1 − Ak₋₁)(1 − Ak)], com Ak = Σ λi/(sμ). Para exponenciais idênticas, R = Erlang C/(sμ). Para atendimento geral com s = 1, Ak = Σ λi/μi e R = Σ λi(σi² + 1/μi²)/2. Wk = Wqk + 1/μk; Lk = λkWk; Lqk = λkWqk.'}</p><p>Fonte: Teoria das filas Modelo MG1 e com prioridades, páginas 8–20, e lista de exercícios correspondente. ${slideConvention?'Para reproduzir os slides 15–17, os quadros de cada classe exibem L = (λ₁ + … + λk)Wk e Lq = (λ₁ + … + λk)Wqk. Esses valores seguem a convenção do material e não devem ser somados para obter o sistema completo.':'Sem interrupção, L e Lq usam a taxa da própria classe.'}</p></details>`;
}

 $('model-choices').innerHTML=models.map(([key,label,desc])=>`<a class="model-choice" href="#/modelo/${key}"><span class="choice-model">${label}</span><span>${desc}</span><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></a>`).join('');
 $('mg-service').addEventListener('change',()=>{if(model==='MG1'){$('cv').value='';syncMGService();}});
 $('form').addEventListener('input',schedule);$('form').addEventListener('change',schedule);$('form').addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);epoch++;run();if(window.innerWidth<=850)$('results-title').scrollIntoView({block:'start'});});$('clear').onclick=clear;
 $('example').onclick=()=>{clear();if(model==='PRIORITY'){$('s').value='1';$('pr-mu').value='20';$('pr-lambda-0').value='2';$('pr-lambda-1').value='10';run();return;}if(model.includes('s'))$('s').value='2';if(/[KN]$/.test(model))$('cap').value='10';$('lambda').value=model.endsWith('N')?'0,2':'3';$('mu').value='4';if(model==='MG1')$('mg-service').value='exponential';run();};
 $('print').onclick=()=>window.print();window.addEventListener('hashchange',route);route();
