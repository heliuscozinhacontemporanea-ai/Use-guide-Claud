import { panelTabsFor, catalogTabLabel } from '../../utils/partnerSegments';
import { usePanelOpeningSegments } from '../../hooks/usePanelOpeningSegments';
import { PartnerHomeHeader } from './PartnerHomeHeader';
import { PartnerHomeSkeleton } from './PartnerHomeSkeleton';
import { PANEL_ROOT_CLASS, PANEL_STACK_CLASS } from './panelLayout';
import { PanelTabsSkeleton, PartnerShortcuts } from './PartnerShortcuts';

/**
 * Moldura do painel enquanto o login e o perfil chegam (D40, DESIGN.md P13): topo, abas e o Início
 * em skeleton, nunca spinner de tela cheia. As abas vêm da cópia do aparelho ou do servidor; sem
 * nenhum dos dois, em skeleton.
 */
export function PartnerPanelFrame({ uid, onBack }: { uid?: string; onBack: () => void }) {
  const segments = usePanelOpeningSegments(uid);
  return (
    <div className={PANEL_ROOT_CLASS} aria-busy="true">
      <div className={PANEL_STACK_CLASS}>
        <PartnerHomeHeader
          loading
          establishments={[]}
          filterName={null}
          otherPending={false}
          onOpenFilter={() => undefined}
          onBack={onBack}
        />
        {segments ? (
          <div inert>
            <PartnerShortcuts
              value="home"
              onChange={() => undefined}
              tabs={panelTabsFor(segments)}
              catalogLabel={catalogTabLabel(segments)}
            />
          </div>
        ) : (
          <PanelTabsSkeleton />
        )}
        <PartnerHomeSkeleton />
      </div>
    </div>
  );
}
