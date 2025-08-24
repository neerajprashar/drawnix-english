import { useBoard } from '@plait-board/react-board';
import classNames from 'classnames';
import {
  ATTACHED_ELEMENT_CLASS_NAME,
  BoardTransforms,
  ThemeColorMode,
} from '@plait/core';
import { Island } from '../island';

export const ThemeToolbar = () => {
  const board = useBoard();
  const theme = board.theme;
  return (
    <Island
      padding={1}
      className={classNames('theme-toolbar', ATTACHED_ELEMENT_CLASS_NAME)}
    >
      <select
        value={theme}
        onChange={(e) => {
          onThemeChange(e.target.value as ThemeColorMode);
        }}
        className="theme-selector"
      >
        <option value="default">Default</option>
        <option value="colorful">Colorful</option>
        <option value="soft">Soft</option>
        <option value="retro">Retro</option>
        <option value="dark">Dark</option>
        <option value="starry">Starry</option>
      </select>
    </Island>
  );
};
