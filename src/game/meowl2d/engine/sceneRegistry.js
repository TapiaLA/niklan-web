import { registerPlazaScene } from '../scenes/plazaScene';
import { registerArcadeScene } from '../scenes/arcadeScene';
import { registerCallejonScene } from '../scenes/callejonScene';

/**
 * Grupos de sprites requeridos por cada escena (permite carga bajo demanda
 * para cuidar VRAM WebGL en Safari iOS 15 y facilita registrar interiores en Fase 1).
 */
export const getSpriteGroupsForScene = (sceneName, season = 'none') => {
  if (sceneName === 'arcade') {
    return ['core', 'arcade'];
  }
  if (sceneName === 'callejon') {
    const groups = ['core', 'callejon'];
    if (season === 'christmas') groups.push('festive');
    return groups;
  }
  const groups = ['core', 'plaza'];
  if (season === 'christmas') {
    groups.push('festive');
  }
  return groups;
};

/**
 * Registro centralizado de escenas de Meowl 2D.
 */
export const registerAllScenes = (k, bridge) => {
  registerPlazaScene(k, bridge);
  registerCallejonScene(k, bridge);
  registerArcadeScene(k, bridge);
};
