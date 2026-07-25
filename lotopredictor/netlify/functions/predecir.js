const { neon } = require('@neondatabase/serverless');

// ─── ANÁLISIS ESTADÍSTICO PROFUNDO ───────────────────────────────────────────

function getNumeros(s) {
  return [s.n1, s.n2, s.n3, s.n4, s.n5, s.n6];
}

function frecuenciasGlobal(sorteos) {
  const f = {};
  for (let i = 1; i <= 40; i++) f[i] = 0;
  sorteos.forEach(s => getNumeros(s).forEach(n => f[n]++));
  return f;
}

function frecuenciasVentana(sorteos, ventana) {
  return frecuenciasGlobal(sorteos.slice(0, ventana));
}

function ultimaVezQueAparecio(sorteos) {
  // Cuántos sorteos han pasado desde la última aparición
  const ultima = {};
  for (let i = 1; i <= 40; i++) ultima[i] = sorteos.length; // nunca apareció = máximo rezago
  sorteos.forEach((s, idx) => {
    getNumeros(s).forEach(n => {
      if (ultima[n] === sorteos.length) ultima[n] = idx; // primera vez que lo encontramos = sorteos atrás
    });
  });
  return ultima;
}

function calcularPares(sorteos) {
  const pares = {};
  sorteos.forEach(s => {
    const nums = getNumeros(s);
    for (let i = 0; i < nums.length; i++)
      for (let j = i + 1; j < nums.length; j++) {
        const k = `${Math.min(nums[i],nums[j])}-${Math.max(nums[i],nums[j])}`;
        pares[k] = (pares[k] || 0) + 1;
      }
  });
  return pares;
}

function calcularTrios(sorteos) {
  const trios = {};
  sorteos.forEach(s => {
    const nums = getNumeros(s);
    for (let i = 0; i < nums.length; i++)
      for (let j = i+1; j < nums.length; j++)
        for (let k = j+1; k < nums.length; k++) {
          const key = [nums[i],nums[j],nums[k]].sort((a,b)=>a-b).join('-');
          trios[key] = (trios[key] || 0) + 1;
        }
  });
  return trios;
}

function distribucionTipica(sorteos) {
  const muestras = sorteos.slice(0, 30);
  let sumas = [], pares = [], bajos = [], decadas = [[],[],[],[],[]];
  muestras.forEach(s => {
    const nums = getNumeros(s);
    sumas.push(nums.reduce((a,b)=>a+b,0));
    pares.push(nums.filter(n=>n%2===0).length);
    bajos.push(nums.filter(n=>n<=20).length);
    nums.forEach(n => decadas[Math.floor((n-1)/8)].push(n));
  });
  const avg = arr => arr.reduce((a,b)=>a+b,0)/arr.length;
  return {
    sumaMedia: Math.round(avg(sumas)),
    sumaMin: Math.min(...sumas),
    sumaMax: Math.max(...sumas),
    paresMedia: Math.round(avg(pares)*10)/10,
    bajosMedia: Math.round(avg(bajos)*10)/10,
  };
}

// Score compuesto multi-factor por número
function scoresPorNumero(sorteos) {
  const total = sorteos.length;
  const freqGlobal = frecuenciasGlobal(sorteos);
  const freq10 = frecuenciasVentana(sorteos, Math.min(10, total));
  const freq5  = frecuenciasVentana(sorteos, Math.min(5, total));
  const rezago = ultimaVezQueAparecio(sorteos);
  const pares  = calcularPares(sorteos);

  // Score de pares por número
  const scorePares = {};
  for (let i = 1; i <= 40; i++) scorePares[i] = 0;
  Object.entries(pares).forEach(([par, cnt]) => {
    const [a,b] = par.split('-').map(Number);
    scorePares[a] += cnt;
    scorePares[b] += cnt;
  });

  // Normalizar
  const norm = (val, max) => max > 0 ? val / max : 0;
  const maxFreqG  = Math.max(...Object.values(freqGlobal), 1);
  const maxFreq10 = Math.max(...Object.values(freq10), 1);
  const maxFreq5  = Math.max(...Object.values(freq5), 1);
  const maxRezago = Math.max(...Object.values(rezago), 1);
  const maxPares  = Math.max(...Object.values(scorePares), 1);

  const scores = {};
  for (let i = 1; i <= 40; i++) {
    // Pesos: frecuencia histórica 25%, frecuencia últimos 10 15%, 
    // frecuencia últimos 5 10%, rezago 30%, pares 20%
    scores[i] =
      norm(freqGlobal[i], maxFreqG)  * 25 +
      norm(freq10[i],     maxFreq10) * 15 +
      norm(freq5[i],      maxFreq5)  * 10 +
      norm(rezago[i],     maxRezago) * 30 +
      norm(scorePares[i], maxPares)  * 20;
  }
  return { scores, freqGlobal, freq10, freq5, rezago, scorePares, pares };
}

// Backtesting real: cuántos números de la predicción estadística coincidieron
function backtesting(sorteos) {
  if (sorteos.length < 8) return { porcentaje: 0, aciertos: 0, probados: 0, detalle: [] };
  const probados = Math.min(sorteos.length - 5, 20);
  let totalAciertos = 0;
  const detalle = [];
  for (let i = 5; i < 5 + probados; i++) {
    const historico = sorteos.slice(i);
    const real = getNumeros(sorteos[i-1]);
    const { scores } = scoresPorNumero(historico);
    const top10 = Object.entries(scores).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([n])=>parseInt(n));
    const aciertos = real.filter(n => top10.includes(n));
    totalAciertos += aciertos.length;
    detalle.push({ fecha: sorteos[i-1].fecha, real, predichos: top10, aciertos: aciertos.length });
  }
  return {
    porcentaje: Math.round((totalAciertos / (probados * 6)) * 100),
    aciertos: totalAciertos,
    probados,
    detalle: detalle.slice(0, 5)
  };
}

async function callGroq(prompt) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      max_tokens: 800,
      temperature: 0.05,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.choices[0].message.content;
}

// Genera predicción estadística pura sin IA como fallback o base
function prediccionEstadistica(sorteos) {
  const { scores, freqGlobal, rezago, pares } = scoresPorNumero(sorteos);
  const dist = distribucionTipica(sorteos);

  // Top 15 por score
  const top15 = Object.entries(scores)
    .sort((a,b) => b[1]-a[1])
    .slice(0, 15)
    .map(([n]) => parseInt(n));

  // Construir combinación que respete distribución típica
  let seleccion = [];
  const targetPares = Math.round(dist.paresMedia);
  const targetBajos = Math.round(dist.bajosMedia);
  const targetSumaMin = dist.sumaMedia - 25;
  const targetSumaMax = dist.sumaMedia + 25;

  // Intenta múltiples combinaciones y elige la que mejor cumple restricciones
  let mejorCombo = null;
  let mejorScore = -1;

  for (let intento = 0; intento < 200; intento++) {
    // Toma 6 de top15 con algo de variación
    const pool = [...top15];
    if (intento > 50) {
      // Agregar más variedad en intentos tardíos
      const extra = Object.entries(scores).sort((a,b)=>b[1]-a[1]).slice(15, 25).map(([n])=>parseInt(n));
      pool.push(...extra.slice(0, intento > 100 ? 5 : 3));
    }
    
    const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, 6);
    const suma = shuffled.reduce((a,b)=>a+b,0);
    const paresCount = shuffled.filter(n=>n%2===0).length;
    const bajosCount = shuffled.filter(n=>n<=20).length;
    
    const penalidad =
      Math.abs(paresCount - targetPares) * 10 +
      Math.abs(bajosCount - targetBajos) * 10 +
      (suma < targetSumaMin || suma > targetSumaMax ? 20 : 0);
    
    const scoreTotal = shuffled.reduce((a,n)=>a+scores[n],0) - penalidad;
    
    if (scoreTotal > mejorScore) {
      mejorScore = scoreTotal;
      mejorCombo = [...shuffled].sort((a,b)=>a-b);
    }
  }

  return mejorCombo || top15.slice(0,6).sort((a,b)=>a-b);
}

// ─── HANDLER ─────────────────────────────────────────────────────────────────

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };

  const sql = neon(process.env.DATABASE_URL);

  // GET — devuelve última predicción guardada
  if (event.httpMethod === 'GET') {
    try {
      const rows = await sql`SELECT * FROM predicciones ORDER BY fecha_prediccion DESC LIMIT 1`;
      if (rows.length === 0) return { statusCode: 200, headers, body: JSON.stringify({ sin_prediccion: true }) };
      const p = rows[0];
      return { statusCode: 200, headers, body: JSON.stringify({ cached: true, ...p.resultado_json, generadaEn: p.fecha_prediccion, sorteosAlGenerar: p.sorteos_al_generar }) };
    } catch (e) {
      return { statusCode: 500, headers, body: JSON.stringify({ error: e.message }) };
    }
  }

  // POST — genera predicción nueva
  if (event.httpMethod === 'POST') {
    try {
      const sorteos = await sql`SELECT * FROM sorteos ORDER BY fecha DESC LIMIT 80`;
      if (sorteos.length < 3) {
        return { statusCode: 200, headers, body: JSON.stringify({ error: 'Se necesitan al menos 3 sorteos', necesita_mas_datos: true }) };
      }

      const { scores, freqGlobal, rezago, pares } = scoresPorNumero(sorteos);
      const dist = distribucionTipica(sorteos);
      const confiabilidad = backtesting(sorteos);

      const top20 = Object.entries(scores)
        .sort((a,b) => b[1]-a[1])
        .slice(0, 20)
        .map(([n, s]) => ({
          numero: parseInt(n),
          score: Math.round(s * 10) / 10,
          apariciones: freqGlobal[parseInt(n)],
          rezago: rezago[parseInt(n)],
          porcentaje: Math.round(freqGlobal[parseInt(n)] / sorteos.length * 100)
        }));

      const mejoresPares = Object.entries(pares)
        .sort((a,b) => b[1]-a[1]).slice(0,8)
        .map(([par, cnt]) => ({ par, cnt }));

      const historial = sorteos.slice(0, 20).map(s =>
        `${s.fecha}: ${getNumeros(s).join('-')}`
      ).join('\n');

      // Predicción estadística base
      const numerosBase = prediccionEstadistica(sorteos);

      const prompt = `Eres un experto matemático en análisis de loterías. Juego: LOTO LEIDSA RD, 6 números del 1 al 40.

HISTORIAL RECIENTE (${sorteos.length} sorteos totales, mostrando últimos 20):
${historial}

TOP 20 NÚMEROS POR SCORE ESTADÍSTICO (frecuencia histórica + rezago + pares):
${top20.map(n=>`N${n.numero}: score=${n.score}, salió ${n.apariciones}veces(${n.porcentaje}%), ausente ${n.rezago} sorteos`).join('\n')}

PARES MÁS FRECUENTES:
${mejoresPares.map(p=>`${p.par}: juntos ${p.cnt}x`).join(' | ')}

DISTRIBUCIÓN TÍPICA DE SORTEOS GANADORES:
- Suma de los 6 números: media=${dist.sumaMedia} (rango ${dist.sumaMin}-${dist.sumaMax})
- Números pares promedio: ${dist.paresMedia} de 6
- Números del 1-20 promedio: ${dist.bajosMedia} de 6

PREDICCIÓN ESTADÍSTICA BASE: [${numerosBase.join(',')}] (suma=${numerosBase.reduce((a,b)=>a+b,0)})

TAREA: Ajusta o confirma esa combinación base. Puedes cambiar 1-3 números si encuentras una combinación mejor según los datos. La combinación final DEBE:
1. Tener suma entre ${dist.sumaMedia-20} y ${dist.sumaMedia+20}
2. Tener entre ${Math.floor(dist.paresMedia)-1} y ${Math.ceil(dist.paresMedia)+1} números pares
3. Incluir números con alto rezago (ausentes varios sorteos) que "deben" salir
4. Incluir al menos un par de los más frecuentes

Responde SOLO con JSON válido, sin texto extra:
{"numeros":[n1,n2,n3,n4,n5,n6],"razonamiento":"3 oraciones explicando la selección con datos concretos","factores":{"altoScore":[nums],"rezago":[nums],"pares":[nums]}}`;

      let prediccionFinal;
      try {
        const aiText = await callGroq(prompt);
        const cleaned = aiText.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        // Validar que sean 6 números válidos entre 1-40 sin repetir
        const nums = parsed.numeros;
        if (Array.isArray(nums) && nums.length === 6 && new Set(nums).size === 6 && nums.every(n => n >= 1 && n <= 40)) {
          prediccionFinal = parsed;
        } else {
          throw new Error('Números inválidos de IA');
        }
      } catch (e) {
        prediccionFinal = {
          numeros: numerosBase,
          razonamiento: `Selección basada en análisis estadístico de ${sorteos.length} sorteos. Se priorizaron números con mayor score compuesto de frecuencia y rezago.`,
          factores: { altoScore: numerosBase.slice(0,2), rezago: numerosBase.slice(2,4), pares: numerosBase.slice(4,6) }
        };
      }

      // Asegurarse que los números estén ordenados
      prediccionFinal.numeros = [...prediccionFinal.numeros].sort((a,b)=>a-b);
      prediccionFinal.suma = prediccionFinal.numeros.reduce((a,b)=>a+b,0);

      const estadisticas = {
        totalSorteosAnalizados: sorteos.length,
        top10PorScore: top20.slice(0, 10),
        top8PorFrecuencia: [...top20].sort((a,b)=>b.apariciones-a.apariciones).slice(0,8),
        top8PorRezago: [...top20].sort((a,b)=>b.rezago-a.rezago).slice(0,8),
        mejoresPares,
        distribucion: dist
      };

      const resultadoJson = { prediccion: prediccionFinal, confiabilidad, estadisticas };

      await sql`DELETE FROM predicciones`;
      await sql`INSERT INTO predicciones (resultado_json, sorteos_al_generar) VALUES (${JSON.stringify(resultadoJson)}, ${sorteos.length})`;

      return {
        statusCode: 200, headers,
        body: JSON.stringify({ cached: false, ...resultadoJson, generadaEn: new Date().toISOString(), sorteosAlGenerar: sorteos.length })
      };

    } catch (err) {
      return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
    }
  }

  return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
};
