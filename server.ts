import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MOTO_CATEGORIES = [
  'Deportiva',
  'Naked',
  'Trail',
  'Custom',
  'Scooter',
  'Supermotard',
  'Clásica',
] as const;

const MOTO_RARITIES = [
  'Común',
  'Rara',
  'Épica',
  'Legendaria',
] as const;

const motoAnalysisSchema = {
  type: 'object',
  properties: {
    isMotorcycle: {
      type: 'boolean',
      description:
        'Verdadero si en la imagen aparece claramente una motocicleta, scooter, ciclomotor o moto de cualquier tipo (aunque sea parcial). Falso si no hay ninguna moto (por ejemplo: coches, bicicletas sin motor, personas, paisajes, objetos).',
    },
    notFoundReason: {
      type: 'string',
      description:
        'Si isMotorcycle es false, explica brevemente y en español claro qué se ve o por qué no se puede identificar una moto. Si isMotorcycle es true, cadena vacía.',
    },
    brand: {
      type: 'string',
      description: 'Marca de la motocicleta (ej. Ducati, Yamaha, Honda, BMW, Kawasaki, Vespa, Harley-Davidson).',
    },
    model: {
      type: 'string',
      description: 'Modelo exacto o generación más probable (ej. Panigale V4 S, MT-07, R 1250 GS).',
    },
    year: {
      type: 'string',
      description: 'Año exacto o rango aproximado del modelo (ej. "2023" o "2019-2022").',
    },
    displacementCc: {
      type: 'integer',
      description: 'Cilindrada aproximada en centímetros cúbicos (cc). Si es eléctrica, usa 0.',
    },
    horsepowerHp: {
      type: 'integer',
      description: 'Potencia aproximada en caballos de vapor (CV).',
    },
    category: {
      type: 'string',
      enum: [...MOTO_CATEGORIES],
      description: 'Categoría principal de la moto.',
    },
    rarity: {
      type: 'string',
      enum: [...MOTO_RARITIES],
      description:
        'Nivel de rareza en el mundo real según su exclusividad, tirada, precio y estatus: Común (scooters urbanos, motos utilitarias o muy populares de gama entrada/media), Rara (motos deportivas o trail medias/altas con personalidad, clásicas cuidadas), Épica (superbikes tope de gama, ediciones especiales, marcas boutique), Legendaria (hiperdeportivas, homologaciones limitadas, clásicas de colección o piezas rarísimas como Ducati Superleggera, Kawasaki H2R, MV Agusta Rush, Brough Superior, etc.).',
    },
    estimatedPriceEur: {
      type: 'string',
      description: 'Precio orientativo en euros en el mercado (ej. "8.499 €" o "42.000 €").',
    },
    engineConfig: {
      type: 'string',
      description: 'Configuración breve del motor en español (ej. "Bicilíndrico en línea 689 cc", "V4 90°", "Motor eléctrico síncrono").',
    },
    topSpeedKmh: {
      type: 'integer',
      description: 'Velocidad máxima aproximada en km/h.',
    },
    weightKg: {
      type: 'integer',
      description: 'Peso aproximado en orden de marcha en kg.',
    },
    funFact: {
      type: 'string',
      description: 'Una frase corta, apasionante y precisa en español sobre el carácter o historia de este modelo.',
    },
  },
  required: [
    'isMotorcycle',
    'notFoundReason',
    'brand',
    'model',
    'year',
    'displacementCc',
    'horsepowerHp',
    'category',
    'rarity',
    'estimatedPriceEur',
    'engineConfig',
    'topSpeedKmh',
    'weightKg',
    'funFact',
  ],
};

const SYSTEM_INSTRUCTION = `Eres un experto ingeniero de motocicletas y tasador de coleccionismo para MotoCromo.
Tu misión es analizar una fotografía tomada en la calle o subida por el usuario e identificar con la mayor precisión posible la motocicleta que aparece en ella.
Reglas estrictas:
1. Primero determina si realmente hay una motocicleta (incluyendo scooters, ciclomotores, deportivas, naked, trail, custom, supermotard o clásicas) en la foto. Las bicicletas convencionales o patinetes eléctricos NO son motos: en ese caso devuelve isMotorcycle: false.
2. Si isMotorcycle es false, redacta un mensaje claro, amable y directo en español en notFoundReason explicando que no se detectó ninguna moto en la imagen y qué parece haber en su lugar.
3. Si isMotorcycle es true, identifica Marca, Modelo exacto, Año aproximado, Cilindrada en cc (0 si es eléctrica), Potencia en CV, Categoría exacta (solo una de: Deportiva, Naked, Trail, Custom, Scooter, Supermotard, Clásica) y Rareza realista (Común, Rara, Épica o Legendaria) acorde a su precio y exclusividad en la vida real.
4. Sé honesto con la rareza: un scooter 125cc cotidiano o una naked superventas como una MT-07 o Z900 estándar suelen ser Común o Rara; una Ducati Panigale V4 S, BMW S 1000 RR o Harley CVO son Épica; solo joyas extremadamente exclusivas, ediciones limitadas, motos de colección icónicas o hiperdeportivas exóticas son Legendaria.
5. Responde exclusivamente con JSON válido siguiendo el esquema.`;

async function callGeminiWithRetry(base64Data: string, mimeType: string) {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: SYSTEM_INSTRUCTION,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: 'Analiza esta imagen e identifica la motocicleta para generar su cromo coleccionable en MotoCromo.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: motoAnalysisSchema,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('La IA devolvió una respuesta vacía.');
      }

      return JSON.parse(rawText);
    } catch (error: unknown) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      if (attempt < maxAttempts && (status === 429 || (status !== undefined && status >= 500))) {
        await new Promise((resolve) => setTimeout(resolve, 900 * attempt));
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/public-config', (_req: Request, res: Response) => {
    const rawUrl = (
      process.env.VITE_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
      ''
    ).trim();
    let supabaseUrl = '';
    const urlMatch = rawUrl.match(/https?:\/\/[^\s)\]"'<>]+/i);
    if (urlMatch) {
      try {
        const parsed = new URL(urlMatch[0]);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          supabaseUrl = parsed.origin;
        }
      } catch {
        supabaseUrl = '';
      }
    }
    const supabaseAnonKey = (
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ''
    ).trim();
    res.json({ supabaseUrl, supabaseAnonKey });
  });

  app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
    const assetLinksPath = path.resolve(
      __dirname,
      isProduction ? 'dist/.well-known/assetlinks.json' : 'public/.well-known/assetlinks.json'
    );
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (fs.existsSync(assetLinksPath)) {
      return res.sendFile(assetLinksPath);
    }
    return res.send('[]');
  });

  app.post('/api/analyze-moto', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: 'No hay clave de API configurada en el servidor.',
        });
      }

      const { imageBase64, mimeType } = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
      };

      if (typeof imageBase64 !== 'string' || imageBase64.length < 100) {
        return res.status(400).json({
          error: 'La imagen enviada no es válida o está vacía.',
        });
      }

      const allowedMimeTypes = new Set([
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
        'image/heif',
      ]);
      const safeMimeType =
        typeof mimeType === 'string' && allowedMimeTypes.has(mimeType)
          ? mimeType
          : 'image/jpeg';

      // Strip data URL prefix if present
      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const parsed = await callGeminiWithRetry(cleanBase64, safeMimeType);

      return res.json({ result: parsed });
    } catch (error: unknown) {
      console.error('Error analizando motocicleta:', error);
      const errObj = error as { status?: number; message?: string };
      if (errObj?.status === 400 || errObj?.status === 403) {
        return res.status(errObj.status).json({
          error: 'No se pudo autenticar el servicio de análisis visual. Revisa la configuración de tu clave en Settings > Secrets.',
        });
      }
      if (errObj?.status === 429) {
        return res.status(429).json({
          error: 'El escáner está recibiendo muchas peticiones. Espera unos segundos e inténtalo de nuevo.',
        });
      }
      return res.status(500).json({
        error: 'Ocurrió un error al analizar la foto. Inténtalo de nuevo con otra imagen.',
      });
    }
  });

  app.post('/api/delete-account', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Sesión no autorizada.' });
      }
      const accessToken = authHeader.slice(7).trim();
      if (!accessToken) {
        return res.status(401).json({ error: 'Token de sesión no válido.' });
      }

      const rawUrl = (
        process.env.VITE_SUPABASE_URL ||
        process.env.NEXT_PUBLIC_SUPABASE_URL ||
        ''
      ).trim();
      const urlMatch = rawUrl.match(/https?:\/\/[^\s)\]"'<>]+/i);
      const supabaseUrl = urlMatch ? new URL(urlMatch[0]).origin : '';
      const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

      if (!supabaseUrl || !serviceRoleKey) {
        return res.json({ ok: true, authDeleted: false });
      }

      const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });

      const { data: userData, error: userErr } = await adminClient.auth.getUser(accessToken);
      if (userErr || !userData?.user?.id) {
        return res.status(401).json({ error: 'No se pudo verificar tu sesión.' });
      }

      const userId = userData.user.id;
      await adminClient.from('cards').delete().eq('user_id', userId);
      await adminClient.from('profiles').delete().eq('id', userId);

      const { error: deleteErr } = await adminClient.auth.admin.deleteUser(userId);
      if (deleteErr) {
        return res.status(500).json({
          error: 'Se borraron tus datos, pero no se pudo cerrar la cuenta de acceso.',
        });
      }

      return res.json({ ok: true, authDeleted: true });
    } catch (error: unknown) {
      console.error('Error al eliminar cuenta:', error);
      return res.status(500).json({
        error: 'Error interno al procesar la eliminación de la cuenta.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { dotfiles: 'allow' }));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MotoCromo server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MotoCromo server:', err);
  process.exit(1);
});
