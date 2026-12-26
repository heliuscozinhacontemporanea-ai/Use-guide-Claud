import { GoogleTranslationAdapter } from './adapters/googleTranslationAdapter';
import { TranslationService } from './services/translationService';

export const translationService = new TranslationService(new GoogleTranslationAdapter());
