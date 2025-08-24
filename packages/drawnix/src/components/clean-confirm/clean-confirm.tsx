import { Dialog, DialogContent } from '../dialog/dialog';
import { useDrawnix } from '../../hooks/use-drawnix';
import './clean-confirm.scss';
import { useBoard } from '@plait-board/react-board';

export const CleanConfirm = ({
  container,
}: {
  container: HTMLElement | null;
}) => {
  const { appState, setAppState } = useDrawnix();
  const board = useBoard();
  const onCancel = () => {
    setAppState({ ...appState, openCleanConfirm: false });
  };
  const onConfirm = () => {
    board.deleteFragment(board.children);
    setAppState({ ...appState, openCleanConfirm: false });
  };
  return (
    <Dialog
      open={appState.openCleanConfirm}
      onOpenChange={(open) => {
        setAppState({ ...appState, openCleanConfirm: open });
      }}
    >
      <DialogContent className="clean-confirm" container={container}>
        <div className="clean-confirm__content">
          <h2 className="clean-confirm__title">Clear Canvas</h2>
          <p className="clean-confirm__description">
            This will clear the entire canvas. Do you want to continue?
          </p>
        </div>
        <div className="clean-confirm__actions">
          <button
            className="clean-confirm__button clean-confirm__button--cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="clean-confirm__button clean-confirm__button--confirm"
            onClick={onConfirm}
          >
            Confirm
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
