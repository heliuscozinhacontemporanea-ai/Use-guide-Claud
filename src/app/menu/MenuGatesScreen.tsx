import { Suspense } from 'react';
import { MyGatesView, SlotCheckInSheet } from '../lazy/menuScreens';

/**
 * Perfil › Portaria (C1): a lista de portarias da equipe. A entrada de atração abre a folha de
 * check-in do horário, que é do domínio de reservas, por isso a junção fica no app.
 */
export function MenuGatesScreen() {
  return (
    <MyGatesView
      renderPlaceGate={({ offerId, slotId, startsAt, timeZone, onClose }) => (
        // Espera própria: a folha baixada sob demanda não troca a lista da Portaria pelo carregando.
        <Suspense fallback={null}>
          <SlotCheckInSheet
            offerId={offerId}
            kind="private_entry"
            slot={{
              id: slotId,
              startsAt,
              endsAt: null,
              capacityTotal: 0,
              capacityReserved: 0,
              capacitySold: 0,
              status: 'open',
            }}
            timeZone={timeZone}
            onClose={onClose}
          />
        </Suspense>
      )}
    />
  );
}
