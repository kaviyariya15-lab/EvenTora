import { Link } from 'react-router-dom';
import { Bot } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function AiButton() {
  const { t } = useTranslation();
  return (
    <Link className="ai-button" to="/ai" aria-label={t('aiAssistant')}>
      <Bot size={22} />
      <span>{t('aiAssistant')}</span>
    </Link>
  );
}
