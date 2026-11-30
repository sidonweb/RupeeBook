import { Link } from 'react-router';
import { CircleCheck, ReceiptText } from 'lucide-react';
import { AssistantBubble, TypingDots, UserBubble } from './ChatBubble';
import UnderstoodSummary from './UnderstoodSummary';
import SalePreviewCard from '../sales/SalePreviewCard';
import PaymentPreviewCard from '../sales/PaymentPreviewCard';
import { useLanguage } from '../../i18n/LanguageContext';

function Welcome({ onExample }) {
  const { t } = useLanguage();
  return (
    <>
      <AssistantBubble>
        <p className="font-semibold">{t.voice.welcome}</p>
        <p className="text-label text-ink-muted">{t.voice.welcomeHint}</p>
      </AssistantBubble>
      <div className="space-y-2 pl-10">
        <p className="text-label font-semibold text-ink-muted">{t.voice.examplesTitle}</p>
        <ul className="space-y-2">
          {t.voice.examples.map((phrase) => (
            <li key={phrase}>
              <button
                type="button"
                onClick={() => onExample(phrase)}
                className="w-full rounded-md border border-dashed border-line-strong px-3 py-2 text-left text-label text-ink-muted active:bg-sunken"
              >
                “{phrase}”
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function AssistantMessage({ message, onReplay, speaking }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-3">
      <AssistantBubble tone={message.tone} onReplay={onReplay} speaking={speaking}>
        {message.tone === 'success' ? (
          <p className="flex items-start gap-2 font-semibold text-success">
            <CircleCheck size={20} aria-hidden className="mt-0.5 shrink-0" />
            <span className="text-ink">{message.text}</span>
          </p>
        ) : (
          <p className={message.tone === 'danger' ? 'text-danger' : ''}>{message.text}</p>
        )}
        {message.understood && <UnderstoodSummary understood={message.understood} />}
        {message.savedTransactionId && (
          <Link to="/transactions" className="mt-2 flex min-h-9 w-fit items-center gap-1.5 text-label font-semibold text-brand-600">
            <ReceiptText size={16} aria-hidden />
            {t.voice.viewTransaction}
          </Link>
        )}
      </AssistantBubble>
      {message.preview &&
        (message.preview.type === 'payment_received' ? (
          <PaymentPreviewCard preview={message.preview} />
        ) : (
          <SalePreviewCard preview={message.preview} />
        ))}
    </div>
  );
}

export default function ConversationView({ messages, interim, busy, speakingText, onReplay, onEditLast, onExample }) {
  const { t } = useLanguage();
  const lastUserIndex = messages.reduce((last, m, i) => (m.role === 'user' && m.source !== 'form' ? i : last), -1);

  return (
    <div className="space-y-4">
      {messages.length === 0 && <Welcome onExample={onExample} />}

      {messages.map((message, index) =>
        message.role === 'user' ? (
          <UserBubble
            key={message.id}
            source={message.source}
            onEdit={index === lastUserIndex && !busy ? onEditLast : undefined}
          >
            {message.text}
          </UserBubble>
        ) : (
          <AssistantMessage
            key={message.id}
            message={message}
            onReplay={onReplay && (() => onReplay(message.text))}
            speaking={speakingText === message.text}
          />
        ),
      )}

      {interim && (
        <UserBubble source="voice" live>
          {interim}
        </UserBubble>
      )}

      {busy === 'thinking' && (
        <AssistantBubble>
          <p className="flex items-center gap-3 text-ink-muted">
            <TypingDots />
            {t.voice.thinking}
          </p>
        </AssistantBubble>
      )}
    </div>
  );
}
