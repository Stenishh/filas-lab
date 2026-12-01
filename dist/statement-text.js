/* Typo tolerance for domain words only; numbers, units and symbols stay intact. */
(function(root){
 const vocabulary='probabilidade probabilidades chegada chegadas atendimento atendimentos descarregar descarga caminhao caminhoes cliente clientes sistema servidor servidores canal canais ocupacao utilizacao ociosidade aguarde aguardar aguardando espera esperando maximo minimo inferior superior quantidade numero variancia prioridade prioridades interrupcao populacao capacidade exponencial poisson constante coeficiente disponibilidade'.split(' ');
 const known=new Set(vocabulary);
 const common={probablidade:'probabilidade',probabilidadee:'probabilidade',descaregar:'descarregar',descarega:'descarrega',atendimeto:'atendimento',clietes:'clientes',sitema:'sistema',agurde:'aguarde',max:'maximo',qtd:'quantidade'};
 function near(a,b){
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length===b.length){const diff=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff.push(i);return diff.length===1||diff.length===2&&diff[1]===diff[0]+1&&a[diff[0]]===b[diff[1]]&&a[diff[1]]===b[diff[0]];}
  if(a.length>b.length)[a,b]=[b,a];
  let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i)===b.slice(i+1);
 }
 function normalize(text){
  const plain=String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return plain.replace(/[a-z]+/g,(word,offset)=>{
   // Do not reinterpret fragments of variables or number/unit combinations.
   if(/[\d_]/.test(plain[offset-1]||'')||/[\d_]/.test(plain[offset+word.length]||''))return word;
   if(common[word])return common[word];
   if(word.length<6||known.has(word))return word;
   const matches=vocabulary.filter(candidate=>near(word,candidate));
   return matches.length===1?matches[0]:word;
  }).replace(/\b(?:hr|hrs)\b/g,'hora')
   .replace(/\bmins\b/g,'minutos')
   .replace(/\bsegs?\b/g,'segundo')
   .replace(/\bpor cada\b/g,'por')
   .replace(/\b(?:a uma taxa de|ao ritmo de|no ritmo medio de)\b/g,'no ritmo de')
   .replace(/\b(?:leva em media|demora em media|gasta em media)\b/g,'leva')
   .replace(/\b(?:media e de|media igual a)\b/g,'media de')
   .replace(/\s+/g,' ').trim();
 }
 root.StatementText={normalize};if(typeof module!=='undefined')module.exports={normalize};
})(globalThis);
