const assert=require('node:assert/strict');
const {locate}=require('./dist/question-guide');
let checks=0;
const cases=[
 ['chegada de 1 a cada 4 min','MM1K','tmc','Tempo médio entre chegadas'],
 ['chegadas a cada 4 min','MM1K','tmc','Tempo médio entre chegadas'],
 ['apenas 3 carros podem ficar em espera','MM1K','cap','K = 3 + 1 = 4'],
 ['apenas apenas 3 carros podem ficar em espera','MM1K','cap','K = 3 + 1 = 4'],
 ['apenas 3 aviões podem permanecer em espera','MMsK','cap','Identifique quantos servidores'],
 ['na ordem de chegada, em um tempo médio de atendimento igual a 0,25 min','MM1K','tms','Tempo médio de atendimento'],
 ['na ordem de chegada','MM1K','model-title','não há campo'],
 ['probablidade de 10 clietes no sitema','MM1','query-n','Número de clientes'],
 ['um carro agurde sua vez na fila no max 0.8','MM1','Wq','0.8'],
 ['tempo medio de atendimeto','MM1','tms','Taxa de atendimento'],
 ['taxa de ocupacaoo 80%','MM1','rho','80'],
 ['um carro aguarde sua vez na fila no máximo 0.8','MM1','Wq','O limite aceitável é 0.8.'],
 ['um carro aguarde sua vez na fila no máximo 0.8','MM1','Wq','não informa a unidade'],
 ['um carro aguarde sua vez na fila no máximo 0,8','MMs','Wq','não informa a unidade'],
 ['espera máxima: aguardar até 0.8 h','MM1','Wq','0.8 h'],
 ['L','MM1','output','L'],
 ['Lq','MM1','output','Lq'],
 ['W','MM1','output','W'],
 ['Wq','MM1','output','Wq'],
 ['clientes fila','MM1','output','Lq'],
 ['clientes sistema','MM1','output','L'],
 ['tempo fila','MM1','output','Wq'],
 ['tempo sistema','MM1','output','W'],
 ['qtd caminhões na fila','MM1','output','Lq'],
 ['fila < 6','MM1','count-limit','Menos de (<)'],
 ['sistema >= 6','MM1','count-limit','Pelo menos (≥)'],
 ['n=10','MM1','query-n','Número de clientes'],
 ['prob 10 chegadas por hora','MM1','poisson-n','digite 10'],
 ['prob 12 atendimentos por hora','MM1','poisson-n','digite 12'],
 ['Wq=15 min','MM1','Wq','15 min'],
 ['rho=80%','MM1','rho','80'],
 ['Lq=3','MM1','Lq','3'],
 ['p0=20%','MM1','p0','20'],
 ['lambda','MM1','lambda','Taxa de chegada'],
 ['mu','MM1','mu','Taxa de atendimento'],
 ['tmc','MM1','tmc','entre chegadas'],
 ['tms','MM1','tms','atendimento'],
 ['s','MMs','s','servidores'],
 ['K','MM1K','cap','Capacidade'],
 ['N','MM1N','cap','População'],
 ['cv','MG1','mg-service','Variabilidade'],
 ['p0','MM1','output','P₀'],
 ['aguarde na fila máximo 0,8h','MM1','Wq','0,8 h'],
 ['espera na fila no máximo 0,8h','MM1','Wq','Meta de espera'],
 ['A cooperativa acha aceitável que um caminhão aguarde na fila sua vez de descarregar no máximo 0,8h.','MM1','Wq','0,8 h'],
 ['o número de caminhões na fila','MM1','output','Lq'],
 ['o número de caminhões no sistema','MM1','output','incluindo fila e atendimento'],
 ['o tempo médio de espera na fila','MM1','output','Wq'],
 ['o tempo médio de espera no sistema','MM1','output','fila mais atendimento'],
 ['quantidade de caminhões aguardando','MMs','output','Lq'],
 ['Calcular a probabilidade de que o número de clientes no sistema seja inferior a 6','MM1','count-limit','digite 6'],
 ['Probabilidade do número de clientes no sistema ser inferior a 6','MMs','count-limit','conta de 0 até 5'],
 ['Probabilidade de menos de 6 clientes na fila','MMs','count-limit','Somente aguardando'],
 ['Probabilidade de no máximo 6 clientes no sistema','MM1','count-limit','No máximo (≤)'],
 ['probabilidade de ocorrer 10 chegadas por hora','MM1','poisson-n','digite 10'],
 ['Qual a probabilidade de que ocorram 12 atendimentos por hora?','MM1','poisson-n','Atendimentos potenciais por servidor'],
 ['Qual a probabilidade de haver 10 clientes no sistema?','MM1','query-n','Número de clientes no sistema'],
 ['Probabilidade de 10 chegadas em uma hora','MMs','poisson-n','60 se for Minuto'],
 ['Probabilidade de 12 atendimentos por hora','MG1','model-choices','disponível'],
 ['w>30','MM1','limit','Digite 30'],
 ['wq>15','MM1','limit','P(Wq > t)'],
 ['P(W > 30)','MMs','limit','P(W > t)'],
 ['WQ > 15 minutos','MMs','limit','somente a espera'],
 ['W <= 30','MM1','limit','1 menos'],
 ['wq>15','MG1','model-choices','não oferece'],
 ['uma fila e um canal','MM1','model-choices','não significa um servidor'],
 ['uma fila e um canal','MM1','model-choices','s = 1'],
 ['Uma fila e dois canais','MMs','s','s = 2'],
 ['Taxa de ocupação do sistema','MMs','output','λ/(sμ)'],
 ['Taxa de ocupação do sistema de 80%','MM1','rho','80% → 80'],
 ['Calcule a taxa de ocupação do sistema com 2 canais','MMs','output','Sistema ocupado'],
 ['Taxa de utilização','PRIORITY','output','taxas de cada classe'],
 ['Qual a probabilidade de haver 3 clientes no sistema?','MM1','query-n','Número de clientes no sistema · n'],
 ['Numero medio de maquinas em operacao','MM1N','output','N − L'],
 ['Qual a probabilidade de esperar mais de 12 minutos?','MM1','limit','P(Wq > t)'],
 ['Probabilidade de ficar mais de 12 minutos no sistema','MMs','limit','P(W > t)'],
 ['Probabilidade de esperar no máximo 30 minutos na fila','MM1','limit','1 menos'],
 ['Probabilidade de mais de 3 clientes','MM1','count-limit','Mais de (>)'],
 ['No máximo 3 clientes no sistema','MMsK','count-limit','No máximo (≤)'],
 ['Pelo menos 2 aviões aguardando','MMsK','count-limit','Somente aguardando'],
 ['Menos de 6 pessoas no sistema','MM1','count-limit','Menos de (<)'],
 ['Probabilidade de exatamente 3 clientes','MM1','query-n','Número de clientes no sistema · n'],
 ['Tempo médio na fila','MM1','output','Wq'],
 ['Número médio de pacientes no sistema','MMs','output','L'],
 ['Número médio de caminhões na fila','MM1','output','Lq'],
 ['Probabilidade de o sistema estar vazio','MMs','output','P₀'],
 ['Proporção de tempo sem ninguém esperando','MM1','count-limit','Exatamente (=)'],
 ['Taxa de chegada lambda','MM1','lambda','λ'],
 ['Taxa de atendimento por servidor','MM1','mu','μ'],
 ['Taxa de chegada lambda','PRIORITY','pr-lambda-0','λ'],
 ['Com interrupção e retomada','PRIORITY','pr-discipline','prioridade'],
 ['Número de servidores','MMs','s','servidores'],
 ['Qual o desvio padrão?','MG1','mg-service','Variabilidade'],
 ['Probabilidade de esperar mais de 12 minutos','MMsK','model-choices','não oferece'],
 ['Probabilidade de mais de 3 clientes','MG1','results-title','não oferece'],
 ['Probabilidade de não esperar para ser atendido','MM1','output','1 menos'],
];
for(const [q,model,target,content] of cases){const found=locate(q,model);assert.ok(found.some(x=>x.target===target&&(x.title+' '+x.description).includes(content)),JSON.stringify({q,found}));checks++;}
for(const q of ['', '  ','Qual é o significado da vida?','<script>alert(1)</script>']){assert.deepEqual(locate(q,'MM1'),[]);checks++;}
assert.ok(!locate('atendimento de 15 minutos','MM1').some(c=>c.symbol==='W'));checks++;
for(const q of ['w>30','wq>15']){const found=locate(q,'MM1');assert.equal(found.length,1);assert.ok(found[0].description.includes('não informa a unidade'));checks++;}
for(const q of ['Probabilidade de ocorrer 10 chegadas por hora','Probabilidade de que ocorram 12 atendimentos por hora']){const found=locate(q,'MM1');assert.equal(found.length,1);assert.equal(found[0].target,'poisson-n');checks++;}
const goalText='Uma cooperativa prevê crescimento na chegada de caminhões. A cooperativa acha aceitável que um caminhão aguarde na fila sua vez de descarregar no máximo 0,8h. Como a equipe de descarga tem condições de descarregar cinco caminhões por hora em média, deseja-se saber:';
const goalData=require('./dist/statement-data').extract(goalText,'MM1');
const typoData=require('./dist/statement-data').extract('Descaregar cinco caminhoes por hora em media.','MM1');
assert.ok(typoData.suggestions.some(c=>c.field==='mu'&&c.value===5));checks++;
const normalize=require('./dist/statement-text').normalize;
assert.ok(locate('tempo médio entre as exigências de atendimento é de 10 horas','MM1N').some(c=>c.target==='tmc'));
assert.ok(!locate('tempo médio entre as exigências de atendimento é de 10 horas','MM1N').some(c=>c.target==='mu'||c.target==='tms'));checks+=2;
assert.ok(locate('tempo de reparação das máquinas com média de 2 horas','MM1N').some(c=>c.target==='tms'));checks++;
const machineInterval=require('./dist/statement-data').extract('Para cada máquina o tempo médio entre as exigências de atendimento é de 10 horas.','MM1N','hora',true);
assert.ok(machineInterval.suggestions.some(c=>c.field==='lambda'&&c.value===.1));
assert.ok(!machineInterval.suggestions.some(c=>c.field==='mu'));checks+=2;
const questionCorpus=require('./fixtures/perguntas-listas.json');
assert.ok(questionCorpus.length>=120);checks++;
for(const item of questionCorpus){assert.ok(item.question.trim());assert.ok(!/\(W\d+=|\(P\(W/.test(item.question));assert.doesNotThrow(()=>locate(item.question,'MM1'));}checks++;
for(const c of require('./fixtures/perguntas-materiais.json')){
 const answers=locate(c.text,c.model);
 if(c.target)assert.ok(answers.some(a=>a.target===c.target),c.source+JSON.stringify(answers));
 if(c.symbol)assert.ok(answers.some(a=>a.symbol===c.symbol),c.source+JSON.stringify(answers));
 if(c.symbols)for(const symbol of c.symbols)assert.ok(answers.some(a=>a.symbol===symbol),c.source+JSON.stringify(answers));
 checks++;
}
const combinedTime=require('./dist/statement-data').extract('O tempo necessário para abastecer um trem é exponencial com média de 6 horas e 40 minutos.','MM1N','hora',true).suggestions.find(c=>c.field==='mu');
assert.equal(combinedTime.unit,'minuto');assert.ok(Math.abs(combinedTime.value-1/400)<1e-12);checks+=2;
for(const phrase of ['intervalo de chegada com media de 30 horas','intervalo de chegada com média igual a 30 horas','intervalo médio entre chegadas de 30 horas']){
 assert.ok(locate(phrase,'MM1N').some(c=>c.target==='tmc'));checks++;
 const data=require('./dist/statement-data').extract(phrase,'MM1N','hora',true);
 assert.ok(data.suggestions.some(c=>c.field==='lambda'&&Math.abs(c.value-1/30)<1e-10));
 assert.ok(data.warnings.some(w=>w.includes('por fonte/trem')));checks+=2;
}
const maintenanceText='Uma indústria metal mecânica instalou 3 máquinas (considerar população finita com N = 10) 3 anos atrás. Cada máquina tem uma distribuição exponencial de quebra, com um tempo médio entre quebras de 200 horas. Cada hora de máquina parada custa R$ 30,00 o que implica que a empresa mantém uma pessoa responsável pelo conserto das máquinas, que precisa, em média, de 10 horas para consertar uma delas. Essa pessoa custa R$ 10,00 por hora e pode ser realocada para desempenhar outras funções caso não esteja fazendo manutenção. Qual o custo diário das máquinas paradas e da mão de obra utilizada para consertá-las? Considerar que a empresa trabalhe um turno de 8 horas por dia.';
for(const model of ['MM1N','MMsN']){
 const data=require('./dist/statement-data').extract(maintenanceText,model,'hora',true);
 for(const [field,value] of [['cap',10],['s',1],['lambda',.005],['mu',.1],['cost-down',30],['cost-labor',10],['shift-hours',8]]){assert.ok(data.suggestions.some(c=>c.field===field&&c.value===value),JSON.stringify(data));checks++;}
}
assert.deepEqual(require('./dist/statement-data').recommend(maintenanceText,'MM1N').models.map(c=>c.key),['MM1N']);checks++;
for(const phrase of ['atende 4 clientes/hr','atende 4 clientes por cada hora','em média atende quatro clientes por hora']){
 const data=require('./dist/statement-data').extract(phrase,'MM1','hora',true);
 assert.ok(data.suggestions.some(c=>c.field==='mu'&&c.value===4&&c.unit==='hora'));checks++;
}
for(const phrase of ['o atendimento leva em média 15 mins','o atendimento demora em média 15 min','o atendimento gasta em média 15 minutos']){
 const data=require('./dist/statement-data').extract(phrase,'MM1','hora',true);
 assert.ok(data.suggestions.some(c=>c.field==='mu'&&Math.abs(c.value-1/15)<1e-10&&c.unit==='minuto'));checks++;
}
const equipmentData=require('./dist/statement-data').extract('O laboratório possui dois equipamentos. Comporta um máximo de 5 pacientes.','MMsK');
assert.ok(equipmentData.suggestions.some(c=>c.field==='s'&&c.value===2));
assert.ok(equipmentData.suggestions.some(c=>c.field==='cap'&&c.value===5));checks+=2;
for(const phrase of ['descarrega 4 carros por hora media','descarrega quatro caminhões por hora em média','em média atende 4 pacientes/h','atende 4 clientes por hora','processa 4 tarefas/h','repara 4 carros por hora','lava 4 carros/h','descarega 4 carros por hora media']){
 for(const model of ['MM1','MMsK']){
  assert.ok(locate(phrase,model).some(c=>c.target==='mu'));checks++;
  const data=require('./dist/statement-data').extract(phrase,model,'minuto',true);
  const c=data.suggestions.find(c=>c.field==='mu');assert.ok(c,phrase);assert.equal(c.value,4);assert.equal(c.unit,'hora');checks+=3;
 }
}
for(const phrase of ['chegada de 1 a cada 4 min','chegadas a cada 4 min','1 a cada 4 min','um cliente a cada 4 minutos','chega um cliente a cada 4 minutos','chegada em média de um a cada 4 min','intervalo entre chegadas de 4 min','tempo entre chegadas igual a 4 min']){
 assert.ok(locate(phrase,'MM1K').some(c=>c.target==='tmc'));checks++;
 const data=require('./dist/statement-data').extract(phrase,'MM1K','hora',true);
 const arrival=data.suggestions.find(c=>c.field==='lambda');assert.equal(arrival.value,.25);assert.equal(arrival.unit,'minuto');checks+=2;
}
const airportText='Os aviões requisitam permissão para aterrissar em um aeroporto de pista única a uma média de um a cada 4 minutos; a distribuição das requisições se aproxima da distribuição de Poisson. Os aviões recebem permissão em uma base de primeiro a chegar, primeiro a ser atendido, sendo que aqueles que não têm condições de pouso imediato devido a congestionamento de tráfego aéreo são colocados em espera, mas por restrições do espaço aéreo da cidade, apenas 3 aviões podem permanecer em espera. O tempo requerido para pousar um avião varia com a experiência do piloto e é exponencialmente distribuído com média de 3 minutos. Determine';
for(const model of ['MM1K','MMsK']){
 const data=require('./dist/statement-data').extract(airportText,model,'hora',true);
 for(const [field,value] of [['s',1],['lambda',.25],['mu',1/3],['cap',4]]){const c=data.suggestions.find(c=>c.field===field);assert.ok(c,JSON.stringify(data));assert.ok(Math.abs(c.value-value)<1e-9);if(['lambda','mu'].includes(field))assert.equal(c.unit,'minuto');checks++;}
}
assert.deepEqual(require('./dist/statement-data').recommend(airportText,'MM1K').models.map(c=>c.key),['MM1K']);checks++;
const minuteService=require('./dist/statement-data').extract('Tempo médio de atendimento igual a 0,25 min','MM1K','hora',true).suggestions.find(c=>c.field==='mu');
assert.equal(minuteService.value,4);assert.equal(minuteService.unit,'minuto');assert.ok(minuteService.explanation.includes('4 por minuto'));checks+=3;
for(const phrase of ['na ordem de chegada, em um tempo médio de atendimento igual a 0,25 min','O atendimento é prestado por um único servidor, na ordem de chegada, em um tempo com média igual a 0,25 minutos.']){
 const data=require('./dist/statement-data').extract(phrase,'MM1K','minuto');
 assert.ok(data.suggestions.some(c=>c.field==='mu'&&c.value===4));
 assert.ok(!data.suggestions.some(c=>c.field==='lambda'));checks+=2;
}
for(const phrase of ['probabilidade do sistema ter mais que dois clientes no sistema','A probabilidade de ter mais do que dois clientes no sistema','probabilidade de mais de 2 clientes no sistema']){
 const item=locate(phrase,'MM1').find(c=>c.target==='count-limit');
 assert.deepEqual(item.fields,{'count-scope':'system','count-relation':'gt','count-limit':'2'});checks++;
}
for(const [phrase,relation,n] of [['menos do que três clientes na fila','lt','3'],['no máximo cinco clientes no sistema','le','5'],['pelo menos dois clientes no sistema','ge','2']]){
 const item=locate(phrase,'MM1').find(c=>c.target==='count-limit');assert.equal(item.fields['count-relation'],relation);assert.equal(item.fields['count-limit'],n);checks++;
}
const multiple=locate('numero médio de clientes no sistema\nnumero médio de clientes na fila','MM1');
assert.deepEqual(multiple.map(c=>c.symbol),['L','Lq']);checks++;
assert.deepEqual(locate('W\r\nWq\r\nL\r\nLq','MM1').map(c=>c.symbol),['W','Wq','L','Lq']);checks++;
assert.equal(locate('Wq\nWq','MM1').length,1);checks++;
assert.deepEqual(locate('w>30 min\nwq>15 min','MM1').map(c=>c.target),['limit','limit']);checks++;
assert.equal(normalize('Wq>15 min; rho=80%; 0,8h; 0.8; lambda1'), 'wq>15 min; rho=80%; 0,8h; 0.8; lambda1');checks++;
assert.ok(goalData.suggestions.some(c=>c.field==='mu'&&c.value===5));
assert.ok(!goalData.suggestions.some(c=>c.field==='lambda'||c.field==='Wq'));
assert.ok(goalData.warnings.some(w=>w.includes('Meta de espera: 0,8 hora')));checks+=3;
console.log(`${checks} perguntas e casos de orientação conferidos.`);
