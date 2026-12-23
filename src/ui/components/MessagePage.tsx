import { MessageCard, type MessageCardProps } from './MessageCard';

interface MessagePageProps
  extends Pick<
    MessageCardProps,
    'icon' | 'tone' | 'title' | 'description' | 'children' | 'secondary'
  > {
  actionLabel: string;
  onAction: () => void;
}

/** Página simples de aviso (não encontrada, acesso, plano em processamento) com uma ação principal. */
export function MessagePage({ actionLabel, onAction, ...card }: MessagePageProps) {
  return (
    <div className="px-4 py-16 max-w-lg mx-auto">
      <MessageCard {...card} heading="h1" action={{ label: actionLabel, onAction }} />
    </div>
  );
}
