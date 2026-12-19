import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const useStudioPreferences = create<{ language: number; intro: boolean }>()(
  persist(() => ({ language: 0, intro: true as boolean }), {
    name: 'studio-preferences',
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

const translations: Record<string, string[]> = {
  'Device Studio': ['Estudio de dispositivos', 'डिवाइस स्टूडियो'],
  'Search dashboard': ['Buscar panel', 'डैशबोर्ड खोजें'],
  'Customize dashboard': ['Personalizar panel', 'डैशबोर्ड बदलें'],
  'Audio tests and sounds': ['Pruebas y sonidos', 'ऑडियो परीक्षण और ध्वनियाँ'],
  'Battery outlook': ['Autonomía estimada', 'बैटरी का अनुमान'],
  'Connection recap': ['Resumen de conexiones', 'कनेक्शन का सारांश'],
  'Sound library': ['Biblioteca de sonido', 'ध्वनि संग्रह'],
  'Connection routines': ['Rutinas de conexión', 'कनेक्शन के नियम'],
  'Last seen': ['Última ubicación', 'पिछला स्थान'],
  'Device passport and backup': ['Ficha del dispositivo y copia', 'डिवाइस विवरण और बैकअप'],
  Timeline: ['Historial', 'इतिहास'],
  'Earphone batteries': ['Baterías de auriculares', 'ईयरबड की बैटरी'],
  'Noise and gesture controls': ['Ruido y gestos', 'शोर और जेस्चर नियंत्रण'],
  Diagnostics: ['Diagnóstico', 'जाँच'],
  'Reset layout': ['Restablecer diseño', 'मूल लेआउट'],
  'Move up': ['Subir', 'ऊपर करें'],
  Done: ['Listo', 'हो गया'],
  Hide: ['Ocultar', 'छिपाएँ'],
  Show: ['Mostrar', 'दिखाएँ'],
  Back: ['Volver', 'वापस'],
  'Add a device in Devices to see its history.': [
    'Añade un dispositivo para ver su historial.',
    'इतिहास देखने के लिए डिवाइस जोड़ें।',
  ],
  'Choose a device above. Try audio at low volume, then customize which cards appear. Data stays local unless you share it.':
    [
      'Elige un dispositivo. Prueba el sonido a bajo volumen y personaliza las tarjetas. Los datos se guardan localmente hasta que los compartas.',
      'ऊपर डिवाइस चुनें। कम आवाज़ पर परीक्षण करें और कार्ड चुनें। साझा करने तक डेटा इसी डिवाइस पर रहता है।',
    ],
};
export function useStudioLanguage() {
  const language = useStudioPreferences((s) => s.language);
  return (key: string) => translations[key]?.[language - 1] ?? key;
}
