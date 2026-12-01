/* Local statement guidance; only explicit user actions apply suggested values. */
(function(root){
 const normalize=(root.StatementText||(typeof require==='function'?require('./statement-text'):null)).normalize;
 function locate(text,model){
  const lines=String(text).split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if(lines.length>1)return lines.flatMap(line=>locate(line,model)).filter((item,index,all)=>all.findIndex(other=>other.title===item.title&&other.description===item.description&&other.target===item.target&&other.symbol===item.symbol)===index);
  let q=normalize(text);const items=[];
  const symbols=q.replace(/^(?:calcule|calcular|determine|encontre)(?: tambem)?\s+(?:o\s+)?/, '').replace(/[.;]$/,'');
  if(/^(?:lq?|wq?|p\d+)(?:\s*(?:,|e|;)\s*(?:lq?|wq?|p\d+))*$/.test(symbols)&&/[lwp]/.test(symbols)){
   const parts=symbols.match(/lq?|wq?|p\d+/g);
   if(parts.length>1||symbols!==q)return parts.flatMap(part=>locate(part,model));
   if(/^p[1-9]\d*$/.test(symbols)){
    if(['MG1','PRIORITY'].includes(model))return [{title:'Probabilidade de quantidade',description:'A distribuição P(n) não está disponível neste modelo.',target:'results-title'}];
    return [{title:'Consultar probabilidade P(n)',description:'Número de clientes no sistema · n = '+symbols.slice(1)+'.',target:'query-n',fields:{'query-n':symbols.slice(1)}}];
   }
  }
  q=q.replace(/fora de servico|nao estao operando/g,'no sistema')
   .replace(/tempo medio entre (?:as )?exigencias de atendimento|tempo medio entre (?:quebras|falhas)/g,'tempo medio entre chegadas')
   .replace(/tempo parado/g,'tempo medio no sistema')
   .replace(/aguardando o inicio (?:dos trabalhos de reparo|da manutencao)|aguarda para inicio da manutencao|aguarda ate conseguir a permissao de pouso/g,'aguardando na fila')
   .replace(/antes de o atendimento comecar|antes do atendimento comecar/g,'na fila')
   .replace(/presentes no laboratorio|no laboratorio|no hospital|no salao/g,'no sistema');
  const writtenNumbers={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20};
  q=q.replace(/\b(mais|menos)\s+do\s+que\b/g,'$1 que')
   .replace(/\b(mais (?:de|que)|menos (?:de|que)|maior (?:do )?que|menor (?:do )?que|superior a|inferior a|no maximo|no minimo|pelo menos|ate|exatamente)\s+([a-z]+)\b/g,(match,relation,word)=>writtenNumbers[word]===undefined?match:relation+' '+writtenNumbers[word]);
  // Expand short requests into the same paths used by complete questions.
  const aliases={l:'numero medio de clientes no sistema',lq:'numero medio de clientes na fila',w:'tempo medio no sistema',wq:'tempo medio na fila',rho:'ocupacao',p0:'probabilidade de sistema vazio',cv:'coeficiente de variacao',s:'numero de servidores',k:'capacidade total',n:'populacao finita',tmc:'tempo medio entre chegadas',tms:'tempo medio de atendimento',lambda:'taxa de chegada',mu:'taxa de atendimento'};
  if(aliases[q])q=aliases[q];
  q=q.replace(/^prob\.?\s+/, 'probabilidade ')
   .replace(/^qtd\.?\s+/, 'quantidade de ')
   .replace(/^tempo\s+fila\b/, 'tempo medio na fila')
   .replace(/^tempo\s+sistema\b/, 'tempo medio no sistema')
   .replace(/^espera\s+fila\b/, 'espera na fila')
   .replace(/^espera\s+sistema\b/, 'tempo medio no sistema')
   .replace(/^chegadas?\s+(\d)/, 'taxa de chegada $1')
   .replace(/^atendimentos?\s+(\d)/, 'taxa de atendimento $1')
   .replace(/^clientes\s+(fila|sistema)$/, (_,scope)=>'numero medio de clientes '+(scope==='fila'?'na fila':'no sistema'))
   .replace(/\b(fila|sistema)\s*(<=|>=|<|>|=)\s*(\d+)/g,(_,scope,op,n)=>'clientes '+(scope==='fila'?'na fila':'no sistema')+' '+({'<':'menos de','>':'mais de','<=':'no maximo','>=':'pelo menos','=':'exatamente'}[op])+' '+n)
   .replace(/\bn\s*(<=|>=|<|>|=)\s*(\d+)/g,(_,op,n)=>'clientes no sistema '+({'<':'menos de','>':'mais de','<=':'no maximo','>=':'pelo menos','=':'exatamente'}[op])+' '+n);
  if(!q)return [];
  const add=(title,description,target,symbol)=>items.push({title,description,target,symbol});
  if(/intervalo(?: medio)? (?:de chegada|entre chegadas)(?: com (?:uma )?media)?/.test(q))add('Intervalo médio de chegada','Chegadas e atendimento → Tempo médio entre chegadas. Informe o tempo e selecione a unidade do enunciado. Ex.: 30 horas → 30, unidade Hora. Não preencha 30 na taxa λ: λ = 1/30 por hora. Em população finita N, confirme que o intervalo é por fonte fora do sistema, não entre as chegadas totais.',model==='PRIORITY'?'pr-lambda-0':'tmc');
  const waitingPlaces=q.match(/(?:apenas|somente|no maximo|maximo de|ate)\s*(\d+)\s+(?:[a-z]+\s+){1,3}?(?:(?:podem|pode)\s+)?(?:permanecer|ficar|aguardar)?\s*(?:em espera|esperando|na fila)/);
  if(waitingPlaces){
   const structural=root.StatementData?.extract(text,'MMsK').suggestions.find(c=>c.field==='s');
   const servers=model==='MM1K'?1:structural?.value;
   add('Capacidade total — K',`O trecho informa ${waitingPlaces[1]} lugares de espera. K inclui também quem está em atendimento: K = espera + servidores. ${servers?`Com ${servers} servidor(es), K = ${waitingPlaces[1]} + ${servers} = ${Number(waitingPlaces[1])+servers}. Preencha Capacidade total com ${Number(waitingPlaces[1])+servers}.`:'Identifique quantos servidores existem. Com 1 servidor, K = '+(Number(waitingPlaces[1])+1)+'; com 2, K = '+(Number(waitingPlaces[1])+2)+'. Não preencha K apenas com os lugares de espera.'}`,model?.endsWith('K')?'cap':'model-choices');
  }
  if(/ordem de chegada|primeiro a chegar,? primeiro a ser atendido|\bfcfs\b|\bfifo\b/.test(q))add('Ordem de chegada — FCFS / FIFO','Quem chega primeiro é atendido primeiro. Nos modelos comuns, essa disciplina já está considerada: não há campo para preencher. Isso não informa a taxa λ nem a distribuição do atendimento.','model-title');
  const knownShort=q.match(/^(lq?|wq?|rho|p0|ρ)\s*(?:=|:)\s*(\d+(?:[.,]\d+)?)(?:\s*(%|h|min|s|dias?|horas?|minutos?|segundos?))?$/);
  if(knownShort){
   const key={l:'L',lq:'Lq',w:'W',wq:'Wq',rho:'rho','ρ':'rho',p0:'p0'}[knownShort[1]];
   const name={L:'Clientes no sistema',Lq:'Clientes aguardando na fila',W:'Tempo médio no sistema',Wq:'Espera média na fila',rho:'Ocupação média por servidor',p0:'Probabilidade de sistema vazio'}[key];
   add('Medida conhecida — '+name,`Abra Informar medidas conhecidas da fila → ${name}. Informe ${knownShort[2]}${knownShort[3]?' '+knownShort[3]:''}. Para tempos, confira e selecione a unidade; para ocupação e probabilidades, o campo usa porcentagem (0,8 como fração equivale a 80%).`,model==='PRIORITY'?'results-title':key);
   return items;
  }
  if(/capacidade|^k\s*[=:]/.test(q))add('Capacidade total — K','Nos modelos com K, preencha Capacidade total: clientes na fila mais clientes em atendimento. Não use apenas o número de lugares de espera.',model?.endsWith('K')?'cap':'model-choices');
  if(/populacao|^n\s*[=:]/.test(q))add('População finita — N','Nos modelos com N, preencha População com o total de fontes, incluindo as que estão operando e as que estão no sistema.',model?.endsWith('N')?'cap':'model-choices');
  const waitGoal=/(?:(?:aceitavel|deseja|pretende|meta)[^.;!?]{0,150})?(?:aguard|esper)[^.;!?]{0,100}(?:no maximo|maximo|ate)\s*(\d+(?:[.,]\d+)?)(?![\d.,])\s*(h\b|horas?\b|minutos?\b|min\b|dias?\b|segundos?\b|s\b)?/.exec(q);
  if(waitGoal)add('Meta de espera na fila',`O limite aceitável é ${waitGoal[1]}${waitGoal[2]?' '+waitGoal[2]:''}. ${!waitGoal[2]?'O trecho não informa a unidade: confira se é hora, minuto, segundo ou dia antes de preencher. ':''}Se a pergunta limita a espera média, abra Informar medidas conhecidas da fila → Espera média na fila · Wq e informe esse tempo com a unidade correspondente. Isso calcula o cenário na fronteira da meta; não é uma espera já observada. Se pede probabilidade de ultrapassar o limite, use Probabilidades de exceder um limite → Tempo. Uma espera média não garante que cada cliente espere no máximo esse tempo. Confira o restante do “deseja-se saber” e as hipóteses do modelo.`,model==='PRIORITY'?'results-title':'Wq');
  const comparisonTime=q.match(/\bw(q)?\s*(>=|<=|>|<|≥|≤)\s*(\d+(?:[.,]\d+)?)/);
  const probability=Boolean(comparisonTime)||/probabilidade|chance|proporcao|porcentagem|percentual|p\s*\(/.test(q);
  const eventCount=q.match(/\b(\d+)\s+(chegadas?|atendimentos?)\b/);
  const interval=/\b(?:por|em|durante|a cada)\s+(?:(?:uma?|\d+(?:[.,]\d+)?)\s+)?(?:horas?|minutos?|segundos?|dias?)\b/.test(q);
  if(probability&&eventCount&&interval){
   if(!['MM1','MMs'].includes(model))add('Contagem de eventos em um intervalo','A consulta Contagens de Poisson em um intervalo está disponível nesta calculadora em M/M/1 e M/M/s. Confira as hipóteses do exercício antes de escolher outro modelo.','model-choices');
   else {
    const service=eventCount[2].startsWith('atendimento');
    add('Contagens de Poisson em um intervalo',`Resultados → Contagens de Poisson em um intervalo. Em Evento, escolha ${service?'Atendimentos potenciais por servidor':'Chegadas'}. Em Quantidade exata de eventos, digite ${eventCount[1]}. Em Duração, informe o intervalo na unidade exibida: “por hora” significa um intervalo de 1 hora (1 se a unidade for Hora; 60 se for Minuto). Para outro intervalo, converta para a unidade exibida. ${service?'Atendimentos potenciais pressupõem um servidor ocupado durante todo o intervalo; se o exercício pede saídas reais, essa consulta não é equivalente.':'A quantidade pedida é uma contagem aleatória no intervalo; mantenha a taxa média λ do enunciado.'} Não use Tenho uma contagem em um intervalo para essa pergunta: essa entrada serve para informar dados observados e inferir taxas.`, 'poisson-n');
   }
   return items;
  }
  const queue=!/no sistema|no salao|no hospital|permanen|incluindo atendimento/.test(q)&&/fila|aguard|espera|wq|antes d[eo] atendimento|antes de ser atendid|para ser atendid|ate ser atendid/.test(q);
  const time=/tempo|demor|esperar|espera|permanen|minut|hora|segund|wq?\b/.test(q);
  const count=/client|pesso|caminh|avia|avio|pacient|taref|ligac|chamad|carro|trem|trens|maquin|robo|motor|numero|quantidade/.test(q);
  const bound=/mais (?:de|que)|maior (?:do )?que|superior|exced|ultrapass|menos (?:de|que)|menor (?:do )?que|inferior|no maximo|no minimo|pelo menos|ate\s+\d|exatamente/.test(q);
  const symbolicTime=Boolean(comparisonTime)||/p\s*\(\s*wq?\b/.test(q);
  if(probability&&time&&(!count||/tempo|minut|hora|segund/.test(q))&&(bound||symbolicTime)){
   if(!['MM1','MMs'].includes(model))add('Probabilidade de tempo','Essa consulta de tempo está disponível em M/M/1 e M/M/s. Escolha um desses modelos somente se ele corresponder ao enunciado. Nos demais modelos, a calculadora não oferece essa distribuição.','model-choices');
   else {
    const upper=Boolean(comparisonTime&&/^(?:<|≤)/.test(comparisonTime[2]))||/menos|menor|inferior|no maximo|ate\s+\d/.test(q);
    add('Probabilidades de exceder um limite',`Campo: Tempo. ${comparisonTime?'Digite '+comparisonTime[3]+' como limite. ':''}Informe o limite e selecione a unidade (Minuto ou Hora). ${comparisonTime&&!/minut|hora|segund|dia/.test(q)?'O trecho não informa a unidade; confira no enunciado antes de preencher. ':''}${comparisonTime?comparisonTime[1]?'Wq é somente a espera na fila. ':'W é o tempo total no sistema: espera mais atendimento. ':''}${queue||/wq/.test(q)?'Resultado: Espera acima do limite — P(Wq > t).':'Resultado: Tempo no sistema acima do limite — P(W > t), que inclui fila e atendimento.'}${upper?' Para a probabilidade de ficar até esse tempo, use 1 menos a probabilidade de exceder o limite.':''}`,'limit');
   }
  }
  if(count&&(bound||(probability&&/\d/.test(q)))&&!/tempo|minut|hora|segund/.test(q)){
   if(['MG1','PRIORITY'].includes(model))add('Probabilidade de quantidade','A calculadora não oferece distribuição de quantidade neste modelo. Médias e variâncias não bastam para determinar todas essas probabilidades.','results-title');
   else {
    const comparison=/no maximo|ate\s+\d/.test(q)?'No máximo (≤)':/pelo menos|no minimo/.test(q)?'Pelo menos (≥)':/menos|menor|inferior/.test(q)?'Menos de (<)':/mais (?:de|que)|maior|superior|exced/.test(q)?'Mais de (>)':'Exatamente (=)';
    const threshold=q.match(/(?:inferior(?:es)?\s+a|menor(?:es)?\s+(?:do\s+)?que|menos\s+(?:de|que)|superior(?:es)?\s+a|maior(?:es)?\s+(?:do\s+)?que|mais\s+(?:de|que)|no maximo|no minimo|pelo menos|ate|exatamente)\s*(\d+)\b/);
    const limitHint=threshold?` Em Quantidade de clientes, digite ${threshold[1]}.${comparison==='Menos de (<)'?` “Inferior a ${threshold[1]}” exclui ${threshold[1]}: conta de 0 até ${Number(threshold[1])-1}.`:''}`:'';
    if(comparison==='Exatamente (=)'&&!queue)add('Consultar probabilidade P(n)','Campo: Número de clientes no sistema · n. Informe o número do enunciado. O resultado é a probabilidade de haver exatamente esse número de clientes no sistema.','query-n');
    else add('Comparar quantidade de clientes',`Resultados → Comparar quantidade de clientes. Em Onde contar, escolha ${queue?'“Somente aguardando na fila”':'“No sistema (fila e atendimento)”'}. Em Comparação, escolha “${comparison}” e informe o número do enunciado.${limitHint} “Mais de 3” inclui 4, 5…; “no máximo 3” inclui 0, 1, 2 e 3.`,'count-limit');
    if(items[items.length-1]?.target==='count-limit')items[items.length-1].fields={
     'count-scope':queue?'queue':'system',
     'count-relation':{'No máximo (≤)':'le','Pelo menos (≥)':'ge','Menos de (<)':'lt','Mais de (>)':'gt','Exatamente (=)':'eq'}[comparison],
     ...(threshold?{'count-limit':threshold[1]}:{})
    };
   }
  }
  if(probability&&queue&&!bound&&!symbolicTime&&!/minut|hora|segund/.test(q))add('Probabilidade de esperar ao chegar',model==='PRIORITY'?'A calculadora não oferece a probabilidade de esperar por classe; ela mostra tempos médios.':'Resultados → Taxas, ocupação e outras medidas → Chance de esperar ao entrar. Se a pergunta pede não esperar, use 1 menos essa probabilidade.','output',model==='PRIORITY'?undefined:'Pespera');
  if(probability&&/vazio|ocios|ninguem no sistema|nenhum cliente no sistema/.test(q))add('Sistema vazio — P₀','Resultados → Taxas, ocupação e outras medidas → Sistema vazio. Com vários servidores, P₀ é a chance de todos estarem ociosos; não é a ociosidade média de cada servidor.','output','P₀');
  if(/ninguem (?:esta )?(?:esperando|aguardando)|nenhum cliente (?:na fila|esperando)|fila vazia/.test(q))add('Nenhum cliente esperando',['MG1','PRIORITY'].includes(model)?'A consulta de distribuição de quantidade não está disponível neste modelo. Fila vazia não é a mesma coisa que sistema vazio.':'Use Comparar quantidade de clientes → Somente aguardando na fila → Exatamente (=) → 0. Fila vazia pode ter clientes em atendimento; não é a mesma coisa que sistema vazio.', ['MG1','PRIORITY'].includes(model)?'results-title':'count-limit');
  if(/ocupac|ocupado|ociosidade|ocioso|utilizacao/.test(q)&&!/vazio/.test(q)){
   const known=/(?:ocupac|utilizacao)[^.;!?]{0,45}\d/.test(q)&&!/qual|calcule|determine|encontre/.test(q);
   const sections=[
    {label:'Se o enunciado fornece o valor',text:model==='PRIORITY'?'Informe as taxas de cada classe. A ocupação é calculada nos resultados.':'Informar medidas conhecidas da fila → Ocupação média por servidor. Digite em %: 80% → 80; fração 0,8 → 80.'},
    {label:'Se pede para calcular / ver o resultado',text:'Preencha os dados do modelo. Consulte Resultados → Taxas, ocupação e outras medidas → Ocupação média por servidor.'},
    {label:'Se pede “sistema ocupado”',text:'Consulte Sistema ocupado (U = 1 − P₀). É a chance de pelo menos um servidor ocupado.'},
    {label:'Se pede ociosidade',text:'Ociosidade por servidor = 1 − ocupação. Ex.: 80% ocupado → 20% ocioso.'},
    {label:'Fórmula da ocupação',text:'Sem perdas: λ/μ com um canal; λ/(sμ) com vários. Em sistemas finitos, use λef no lugar de λ.'}
   ];
   add('Ocupação e ociosidade',sections.map(s=>s.label+': '+s.text).join('\n'),known&&model!=='PRIORITY'?'rho':'output',known&&model!=='PRIORITY'?undefined:model==='PRIORITY'?'ρ':'λef/(sμ)');
   items[items.length-1].sections=sections;
  }
  if(/bloque|recus|rejeit|sinal de ocupado|sistema cheio|lotad/.test(q))add('Bloqueio e chegadas recusadas','Nos modelos com K: Resultados → Taxas, ocupação e outras medidas → Probabilidade de bloqueio. K inclui quem está em atendimento. Para recusas por hora, use a taxa de chegadas recusadas.','output','Pbloqueio');
  if(!probability&&time&&!(count&&/numero|quantidade/.test(q)&&!/tempo|demora/.test(q))&&!/tempo medio (?:entre chegadas|de atendimento)|taxa/.test(q)&&!(!queue&&!/no sistema/.test(q)&&/atendimento|servico|reparo|entre chegadas|descarreg|atende|processa|repara|conserta|lava|pousa/.test(q))){
   const key=queue?'Wq':'W';
   add(key==='Wq'?'Espera média na fila — Wq':'Tempo médio no sistema — W',`Resultados → ${key==='Wq'?'Tempo na fila: antes de começar o atendimento.':'Tempo no sistema: fila mais atendimento.'}${model==='PRIORITY'?' Procure o quadro da classe pedida.':''}`,'output',key);
  }
  if(/em operacao|operacionais|disponibilidade/.test(q)&&model&&model.endsWith('N'))add('População e disponibilidade','Resultados → População e disponibilidade. “Em operação” é N − L. “Disponibilidade individual” é (N − L)/N.','output',/disponibilidade/.test(q)?'A':'N − L');
  const meanCount=/medio|media|esperado|esperada/.test(q)||(/numero|quantidade/.test(q)&&/na fila|no sistema|aguardando/.test(q)&&!bound&&!/\d/.test(q));
  if(!probability&&count&&meanCount&&!/em operacao|operacionais|disponibilidade|tempo|taxa|minut|hora|segund/.test(q))add(queue?'Clientes médios na fila — Lq':'Clientes médios no sistema — L',`Resultados → ${queue?'Na fila (Lq): quantidade média aguardando, sem contar quem está em atendimento.':'No sistema (L): quantidade média total, incluindo fila e atendimento.'} Caminhões, pessoas e máquinas são os clientes do modelo. ${!/medio|media/.test(q)?'Interpretei “número” como quantidade média; para uma probabilidade, informe também a condição, como “exatamente 3” ou “menos de 6”. ':''}${model==='PRIORITY'?'Veja a classe solicitada; com interrupção, L e Lq seguem a taxa acumulada dos slides.':''}`,'output',queue?'Lq':'L');
  if(/taxa de chegada|lambda|λ|tempo (?:medio )?entre chegadas|intervalo (?:medio )?entre chegadas|chegadas?[^.;!?]*a cada|^(?!(?:.*atendimento|.*servico|.*reparo)).*a cada/.test(q)){
   const interval=/a cada|entre chegadas/.test(q);
   add(interval?'Tempo médio entre chegadas — TMC':'Taxa de chegada — λ',interval?'Preencha Tempo médio entre chegadas com o intervalo, na unidade do enunciado. “A cada 10 horas” → 10 Hora; λ = 1/10 = 0,10000 por hora. Isso descreve novas chegadas ou falhas, não a duração do reparo. Em população finita N, o intervalo é por máquina em operação.':'Preencha Taxa de chegada · λ com quantos chegam por unidade de tempo. Ex.: 3 clientes por hora → 3, unidade Hora. Use a taxa ou o tempo médio entre chegadas, sem precisar preencher ambos.',model==='PRIORITY'?'pr-lambda-0':interval?'tmc':'lambda');
  }
  const serviceTime=/tempo medio de atendimento|tempo de servico|tempo de repar(?:o|acao)|(?:atendimento|reparo|conserto) de \d/.test(q);
  if(/taxa de atendimento|\bmi\b|\bmu\b|μ|tempo medio de atendimento|tempo de servico|tempo de repar(?:o|acao)|\b(?:descarreg|atende|processa|repara|conserta|lava|pousa)|^(?:atendimento|servico|reparo) (?:de|em|:) /.test(q))add(serviceTime?'Tempo médio de atendimento — TMS':'Taxa de atendimento — μ',serviceTime?'Preencha Tempo médio de atendimento com a duração de UM serviço. Ex.: reparo de 2 horas → 2, unidade Hora. Taxa de atendimento equivalente: μ = 1/2 = 0,50000 por hora. Não use esse tempo no intervalo entre chegadas.':'Preencha Taxa de atendimento por servidor · μ com quantos UM servidor atende por unidade de tempo. Ex.: “descarrega 4 carros por hora” → 4, unidade Hora. Não é o tempo médio entre chegadas. Se o enunciado fornece a duração do serviço, use Tempo médio de atendimento.',model==='PRIORITY'?'pr-service':serviceTime?'tms':'mu');
  if(/\bfila(?:s)?\b/.test(q)&&!/tempo|espera media|numero medio|probabilidade|chance/.test(q))add('Fila: clientes aguardando','Fila é o grupo de clientes que espera atendimento. “Uma fila” significa uma linha de espera; não significa um servidor nem um cliente. Não preencha s, Lq ou K com 1 por esse motivo. Lq é a quantidade média de clientes esperando; K é a capacidade total, quando informada. Uma fila pode alimentar um ou vários canais.','model-choices');
  if(/\b(?:canal|canais|servidor|servidores|atendentes?)\b/.test(q))add('Canais de atendimento — servidores',`Canal é um servidor que atende um cliente por vez, como caixa, guichê ou máquina. “Um canal” significa s = 1; dois canais em paralelo significam s = 2, mesmo com uma única fila. ${model&&model.includes('s')||model==='PRIORITY'?'Preencha Número de servidores · s com a quantidade de canais.':'Nos modelos com 1 (M/M/1, M/G/1 e variantes), um canal já está definido. Para vários canais, escolha um modelo com s, conferindo as demais hipóteses.'} A taxa μ é por canal, não a soma dos canais.`,model&&model.includes('s')||model==='PRIORITY'?'s':'model-choices');
  if(/variancia|desvio padrao|coeficiente de variacao|segundo momento/.test(q))add('Variabilidade do atendimento','Em M/G/1, abra Tipo de atendimento e informe CV, desvio padrão, variância ou segundo momento. Em prioridades com atendimento geral, informe a variância por classe.',model==='PRIORITY'?'pr-service':model==='MG1'?'mg-service':'model-choices');
  if(/prioridade|interrupcao|preempt/.test(q))add('Disciplina de prioridade','Escolha Prioridades. Em Disciplina de prioridade, selecione sem interrupção ou com interrupção e retomada conforme o enunciado. A classe 1 tem a maior prioridade.',model==='PRIORITY'?'pr-discipline':'model-choices');
  if(/custo|multa|reais|r\$/.test(q))add('Custos e multas','Use as médias calculadas para montar o custo pedido: por exemplo, custo por hora × L × horas de trabalho. A calculadora não oferece um campo de custo nem uma distribuição de multas por atraso.','results-title');
  return items;
 }
 root.QuestionGuide={locate};
 if(typeof module!=='undefined')module.exports={locate};
 if(typeof document==='undefined')return;
 const form=document.getElementById('question-guide-form');if(!form)return;
 const results=document.getElementById('question-guide-answer'),notice=document.getElementById('question-guide-notice');
 function go(item){
  if(document.getElementById('status').textContent==='Atualizando')document.getElementById('form').requestSubmit();
  let target=document.getElementById(item.target);
  if(item.target==='model-choices'&&document.getElementById('choose-page').hidden){location.hash='#/';notice.textContent='Escolha o modelo que corresponde às hipóteses do enunciado.';return;}
  if(item.symbol){const labels=[...document.querySelectorAll('#output .measure-label>span')];const match=labels.find(el=>el.textContent===item.symbol);if(match)target=match.closest('.main-measure');else target=null;}
  if(!target||target.closest('[hidden]')){notice.textContent='Escolha o modelo e preencha os dados conhecidos para gerar os resultados. Depois, use este botão novamente.';return;}
  if(item.fields){
   for(const [id,value] of Object.entries(item.fields)){const field=document.getElementById(id);if(field)field.value=value;}
   target.dispatchEvent(new Event('input',{bubbles:true}));
  }
  for(let el=target.parentElement;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
  if(!target.matches('input,select,button,a,summary'))target.tabIndex=-1;
  target.scrollIntoView({block:'center',behavior:'auto'});target.focus({preventScroll:true});notice.textContent='';
 }
 const dataResults=document.getElementById('statement-data-results');
 let pendingModelText=null;
 const labels={lambda:'Taxa de chegada · λ (lambda)',mu:'Taxa de atendimento por servidor · μ (mi)',s:'Número de servidores · s',rho:'Ocupação média por servidor · ρ',W:'Tempo médio no sistema · W',Wq:'Espera média na fila · Wq',sd:'Desvio padrão · σ',variance:'Variância · σ²','pr-count':'Número de classes','pr-mu':'Taxa de atendimento por servidor · μ (mi)','mg-service':'Tipo de atendimento'};
 const unitSeconds={hora:3600,minuto:60,segundo:1,dia:86400,mes:2592000};
 function fieldLabel(c,model){return ({'cost-down':'Custo de máquina parada · R$/hora','cost-labor':'Custo de mão de obra · R$/hora','shift-hours':'Duração do turno · horas/dia'})[c.field]||(c.field==='cap'?(model.endsWith('N')?'População · N':'Capacidade total · K'):c.field.startsWith('pr-lambda-')?'Taxa de chegada da classe '+(Number(c.field.split('-').pop())+1)+' · λ':labels[c.field]||c.field);}
 function applySuggestion(c,model){
  const el=document.getElementById(c.field);
  if(!el||el.closest('[hidden]')){notice.textContent='O campo não está disponível neste modo. Em prioridades, confira o número de classes e o tipo de atendimento.';return;}
  if(c.field==='pr-count'){
   if(Number(el.value)>=c.value){notice.textContent='O formulário já tem classes suficientes; mantive as entradas.';return;}
   el.value=String(c.value);el.dispatchEvent(new Event('change',{bubbles:true}));notice.textContent='Número de classes atualizado. Agora confira e preencha cada taxa.';return;
  }
  if(c.field==='mg-service'){
   if(el.value!=='general'&&el.value!==c.value){notice.textContent='Mantive o tipo de atendimento que você já escolheu. Confira a sugestão antes de trocar manualmente.';return;}
   if(['cv','sd','variance','second'].some(id=>document.getElementById(id)?.value.trim())){notice.textContent='Já há dados de variabilidade preenchidos; mantive esses valores. Confira o tipo de atendimento manualmente.';return;}
   el.value=c.value;el.dispatchEvent(new Event('change',{bubbles:true}));notice.textContent='Tipo de atendimento atualizado conforme o enunciado.';return;
  }
  if(el.value.trim()!==''){notice.textContent='Mantive o valor que você já preencheu em '+fieldLabel(c,model)+'. Para usar a sugestão, confira e limpe esse campo primeiro.';return;}
  const alternative=c.field==='lambda'?'tmc':c.field==='mu'?'tms':null;
  if(alternative&&document.getElementById(alternative)?.value.trim()){notice.textContent='Já há um tempo médio preenchido para essa taxa. Mantive os dados; confira a conversão mostrada na sugestão.';return;}
  let number=c.value;
  const unitSelect=document.getElementById(c.field+'-unit');
  if(c.unit&&unitSelect)unitSelect.value=c.unit;
  else if(c.unit&&c.field.startsWith('pr-'))number*=unitSeconds[document.getElementById('unit').value]/unitSeconds[c.unit];
  el.value=String(Number(number.toPrecision(14))).replace('.',',');
  el.dispatchEvent(new Event('input',{bubbles:true}));
  notice.textContent='Preenchido: '+fieldLabel(c,model)+'. Confira o valor e a unidade.';
 }
 function renderModel(text,model){
  const box=document.getElementById('statement-model-results');box.replaceChildren();
  if(!root.StatementData?.recommend)return;
  const suggestion=root.StatementData.recommend(text,model),heading=document.createElement('h3'),detail=document.createElement('p');
  heading.textContent=suggestion.matches?'O modelo selecionado corresponde aos indícios do texto':suggestion.models.length?'Confira o modelo de fila':'Faltam hipóteses para indicar um modelo';
  detail.textContent=[...suggestion.reasons,suggestion.check].filter(Boolean).join(' ');box.append(heading,detail);
  suggestion.models.forEach(item=>{
   const p=document.createElement('p'),label=document.createElement('strong');label.textContent=item.name+(item.key===model?' — modelo atual':'');p.append(label);
   if(item.key!==model){const link=document.createElement('a');link.className='quiet model-suggestion-link';link.href='#/modelo/'+item.key;link.textContent='Abrir '+item.name;
    link.addEventListener('click',()=>{pendingModelText=document.getElementById('question-text').value;});p.append(document.createTextNode(' '),link);}
   box.append(p);
  });
 }
 function renderData(text,model){
  dataResults.replaceChildren();if(!root.StatementData)return 0;
  const parsed=root.StatementData.extract(text,model,document.getElementById('unit').value,true);
  if(parsed.clarifications?.length){
   const heading=document.createElement('h3'),p=document.createElement('p');heading.textContent='O que esse tempo representa?';p.textContent='Um tempo sozinho pode ser chegada, atendimento ou espera. Escolha o significado do trecho para indicar o campo correto.';dataResults.append(heading,p);
   for(const item of parsed.clarifications){const button=document.createElement('button');button.type='button';button.className='quiet fragment-choice';button.textContent=item.label;button.addEventListener('click',()=>{document.getElementById('question-text').value=item.text;form.requestSubmit();});dataResults.append(button);}
   return parsed.clarifications.length;
  }
  if(!parsed.suggestions.length)return 0;
  const heading=document.createElement('h3');heading.textContent='Dados identificados no enunciado';dataResults.append(heading);
  const list=document.createElement('ul');
  parsed.suggestions.forEach(c=>{
   const li=document.createElement('li'),title=document.createElement('strong'),detail=document.createElement('p'),source=document.createElement('p'),button=document.createElement('button');
   const value=typeof c.value==='string'?(c.value==='constant'?'Constante':'Exponencial'):c.value.toLocaleString('pt-BR',{maximumSignificantDigits:10});
   title.textContent=fieldLabel(c,model)+': '+value+(c.unit?' '+(['lambda','mu','pr-mu'].includes(c.field)||c.field.startsWith('pr-lambda-')?'por ':'')+c.unit+(c.field==='variance'?'²':''):'')+(c.field==='rho'?'%':'');
   detail.textContent=c.explanation;source.className='hint';source.textContent='Trecho identificado: “'+c.source+'”.';
   button.type='button';button.className='quiet';button.textContent='Usar este valor';button.dataset.field=c.field;button.addEventListener('click',()=>applySuggestion(c,model));
   li.append(title,detail,source);if(!c.infoOnly)li.append(button);list.append(li);
  });dataResults.append(list);
  for(const warning of parsed.warnings){const p=document.createElement('p');p.className='hint';p.textContent=warning;dataResults.append(p);}
  return parsed.suggestions.length;
 }
 form.addEventListener('submit',event=>{
  event.preventDefault();results.replaceChildren();dataResults.replaceChildren();document.getElementById('statement-model-results').replaceChildren();notice.textContent='';
  const text=document.getElementById('question-text').value;
  const match=location.hash.match(/^#\/modelo\/(\w+)$/),model=match?match[1]:null;
  if(!text.trim()){notice.textContent='Digite a pergunta que você quer localizar.';return;}
  renderModel(text,model);
  const dataCount=renderData(text,model);
  const question=/\r?\n/.test(text)?null:text.match(/(?:qual|quais|calcule|determine|pede-se|encontre)[\s\S]*$/i);
  const answers=locate(question?question[0]:text,model);
  if(!answers.length&&!dataCount){notice.textContent='Não identifiquei uma medida com segurança. Tente uma pergunta por vez, como “tempo médio na fila”, “probabilidade de mais de 3 clientes” ou “probabilidade de esperar mais de 12 minutos”.';return;}
  answers.forEach(item=>{
   const entry=document.createElement('li'),title=document.createElement('strong'),button=document.createElement('button');
   title.textContent='Use: '+item.title;entry.append(title);
   if(item.sections)for(const section of item.sections){
    const p=document.createElement('p'),label=document.createElement('strong');label.textContent=section.label;
    p.append(label,document.createElement('br'),document.createTextNode(section.text));entry.append(p);
   }else{const p=document.createElement('p');p.textContent=item.description;entry.append(p);}
   button.type='button';button.className='quiet';button.textContent='Ir até essa parte';button.addEventListener('click',()=>go(item));entry.append(button);results.append(entry);
  });
 });
 window.addEventListener('hashchange',()=>{results.replaceChildren();dataResults.replaceChildren();document.getElementById('statement-model-results').replaceChildren();notice.textContent='';if(pendingModelText!==null){document.getElementById('question-text').value=pendingModelText;pendingModelText=null;document.querySelector('.question-guide').open=true;form.requestSubmit();}});
 document.getElementById('question-text').addEventListener('input',()=>{dataResults.replaceChildren();results.replaceChildren();document.getElementById('statement-model-results').replaceChildren();notice.textContent='';});
})(globalThis);
