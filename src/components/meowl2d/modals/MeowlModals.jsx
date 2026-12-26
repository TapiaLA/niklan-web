import { getNpcDefinition, isNpcDialogId } from '../../../game/meowl2d/npcCatalog';
import LandmarkModal from './LandmarkModal';
import ArcadeResultModal from './ArcadeResultModal';
import BackpackModal from './BackpackModal';
import ChatModal from './ChatModal';
import ControlsModal from './ControlsModal';
import NpcDialogModal from './NpcDialogModal';
import MercadoTradeModal from './MercadoTradeModal';

const LANDMARK_DIALOGS = ['kiosco', 'palacio', 'mercado_negro', 'portal_arcade'];

/**
 * Capa unificada de modales y diálogos RPG de Meowl 2D.
 */
const MeowlModals = ({
  activeDialog,
  runtimeError,
  sceneMode,
  session,
  blurAndFocusCanvas,
  onOpenDialog,
  onSendBubble,
  onCloseDialog,
}) => {
  if (runtimeError) return null;

  const isLandmarkDialog = LANDMARK_DIALOGS.indexOf(activeDialog) !== -1;
  const isNpcDialog = isNpcDialogId(activeDialog);
  const isTradeDialog = typeof activeDialog === 'string' && activeDialog.indexOf('trade:') === 0;
  const tradeMode = isTradeDialog ? activeDialog.slice(6) : null;

  return (
    <>
      {/* Caja inferior estilo Pokémon para NPCs */}
      {isNpcDialog && (
        <NpcDialogModal
          key={activeDialog}
          npc={getNpcDefinition(activeDialog)}
          onSelectAction={(actionId) => onOpenDialog(actionId)}
          onClose={onCloseDialog}
        />
      )}

      {/* Modales centrados / bottom-sheet para edificios, comercio y utilidades */}
      {activeDialog && !isNpcDialog && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={onCloseDialog}
          className="absolute inset-0 z-30 bg-portal-bg/75 backdrop-blur-md p-3 sm:p-5 flex items-end sm:items-center justify-center overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${
              isTradeDialog ? 'max-w-xl' : 'max-w-lg'
            } max-h-[90%] overflow-y-auto bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5`}
          >
            {isLandmarkDialog && (
              <LandmarkModal
                landmarkId={activeDialog}
                capitalInfo={session.capitalInfo}
                soberanasCount={session.soberanasCount}
                mercadoNegro={session.mercadoNegro}
                mercadoNegroItems={session.mercadoNegroItems}
                playerSummary={session.playerSummary}
                juegoEstado={session.juegoEstado}
                startingArcade={session.startingArcade}
                startError={session.startError}
                onStartArcade={session.handleArcadeStart}
                onClose={onCloseDialog}
              />
            )}
            {isTradeDialog && (
              <MercadoTradeModal
                key={tradeMode}
                initialMode={tradeMode}
                accessToken={session.accessToken}
                playerSummary={session.playerSummary}
                subastasActivas={session.subastasActivas}
                onApplyCoinsDelta={session.applyCoinsDelta}
                onRefreshProgress={session.refreshServerProgress}
                onClose={onCloseDialog}
              />
            )}
            {activeDialog === 'chat' && (
              <ChatModal onSendBubble={onSendBubble} onClose={onCloseDialog} />
            )}
            {activeDialog === 'backpack' && (
              <BackpackModal playerSummary={session.playerSummary} onClose={onCloseDialog} />
            )}
            {activeDialog === 'controls' && (
              <ControlsModal
                sceneMode={sceneMode}
                seasonPref={session.seasonPref}
                seasonUrlOverride={session.seasonUrlOverride}
                activeSeasonMeta={session.activeSeasonMeta}
                onSelectSeason={session.handleSelectSeason}
                blurAndFocusCanvas={blurAndFocusCanvas}
                onClose={onCloseDialog}
              />
            )}
          </div>
        </div>
      )}

      <ArcadeResultModal
        arcadeResult={session.arcadeResult}
        startingArcade={session.startingArcade}
        onBackToPlaza={session.handleBackToPlaza}
        onPlayAgain={session.handleArcadeStart}
      />
    </>
  );
};

export default MeowlModals;
