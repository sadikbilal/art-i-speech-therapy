import { Cutscene } from '../types';
import { colors } from '../theme';

const CUTSCENES: Record<string, Cutscene> = {
  arc1_intro: {
    id: 'arc1_intro',
    title: 'Macera Başlıyor',
    panels: [
      {
        backgroundColors: [colors.sky[300], colors.violet[500]],
        companionMood: 'idle',
        sceneEmoji: '🌟',
        dialogue: 'Merhaba küçük kaşif! Ben Misi, senin konuşma arkadaşın!',
        speakerName: 'Misi',
      },
      {
        backgroundColors: [colors.violet[400], colors.tangerine[500]],
        companionMood: 'excited',
        sceneEmoji: '🗺️',
        dialogue: 'Birlikte büyük bir maceraya çıkıyoruz. Sesini kullanarak gizli kapıları açacaksın!',
        speakerName: 'Misi',
      },
      {
        backgroundColors: [colors.tangerine[400], colors.golden[500]],
        companionMood: 'happy',
        sceneEmoji: '✨',
        dialogue: 'Her doğru ses bir yıldız kazandırır. Hazır mısın? Hadi başlayalım!',
        speakerName: 'Misi',
      },
    ],
  },

  arc1_mid: {
    id: 'arc1_mid',
    title: 'Gizemli Orman',
    panels: [
      {
        backgroundColors: [colors.mint[400], colors.sky[500]],
        companionMood: 'thinking',
        sceneEmoji: '🌲',
        dialogue: 'Vay be! Ormanın derinliklerine ulaştık. Burası çok gizemli...',
        speakerName: 'Misi',
      },
      {
        backgroundColors: [colors.sky[400], colors.violet[400]],
        companionMood: 'excited',
        sceneEmoji: '🦋',
        dialogue: 'Bak, konuşan kelebekleri var! Onlar da sesi çok seviyor. Sesini duyunca dans ediyorlar!',
        speakerName: 'Misi',
      },
      {
        backgroundColors: [colors.violet[300], colors.golden[400]],
        companionMood: 'happy',
        sceneEmoji: '🎵',
        dialogue: 'Sen harika iş çıkarıyorsun! Devam et, maceranın sonu yakın!',
        speakerName: 'Misi',
      },
    ],
  },

  arc1_ending: {
    id: 'arc1_ending',
    title: 'Zafer!',
    panels: [
      {
        backgroundColors: [colors.golden[300], colors.tangerine[400]],
        companionMood: 'celebrating',
        sceneEmoji: '🏆',
        dialogue: 'İNANILMAZ! İlk büyük maceranı tamamladın!',
        speakerName: 'Misi',
      },
      {
        backgroundColors: [colors.tangerine[400], colors.coral[400]],
        companionMood: 'celebrating',
        sceneEmoji: '🎉',
        dialogue: 'Tüm sesler senin arkadaşın oldu. Harika bir konuşmacısın!',
        speakerName: 'Misi',
      },
      {
        backgroundColors: [colors.violet[400], colors.golden[400]],
        companionMood: 'happy',
        sceneEmoji: '⭐',
        dialogue: 'Seni çok seviyorum, kahramanım. Bir sonraki maceraya hazır ol!',
        speakerName: 'Misi',
      },
    ],
  },
};

export function getCutscene(cutsceneId: string): Cutscene | null {
  return CUTSCENES[cutsceneId] ?? null;
}

export const ALL_CUTSCENE_IDS = Object.keys(CUTSCENES);
