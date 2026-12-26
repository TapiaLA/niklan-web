import { getThemePalette } from '../palette';
import { buildArcadeSpriteJobs } from './arcadeSprites';
import { buildBuildingSpriteJobs, buildLampHaloJob } from './buildingSprites';
import { buildCallejonSpriteJobs } from './callejonSprites';
import { buildCharacterSpriteJobs } from './characterSprites';
import { buildFestiveSpriteJobs } from './festiveSprites';
import { buildSnowTerrainSpriteJobs, buildTerrainSpriteJobs } from './terrainSprites';

// Registro por instancia de KAPLAY para evitar recargar grupos ya subidos a VRAM WebGL
const loadedGroupsByInstance = new WeakMap();

const getLoadedSet = (k) => {
  let set = loadedGroupsByInstance.get(k);
  if (!set) {
    set = new Set();
    loadedGroupsByInstance.set(k, set);
  }
  return set;
};

/**
 * Carga grupos específicos de sprites procedurales bajo demanda para cuidar
 * la VRAM WebGL en Safari iOS 15 (ej. ['core', 'plaza', 'festive'] o ['core', 'arcade']).
 */
export const loadSpritesByGroup = async (
  k,
  {
    theme = 'night',
    season = 'none',
    cloakTheme,
    petSpecies = null,
    groups = ['core', 'plaza', 'festive', 'arcade'],
  } = {}
) => {
  const pal = getThemePalette(theme);
  const isChristmas = season === 'christmas';
  const loaded = getLoadedSet(k);
  const jobs = [];

  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    if (loaded.has(group)) continue;

    if (group === 'core') {
      jobs.push(
        ...buildCharacterSpriteJobs(k, pal, { cloakTheme, petSpecies }),
        ...buildLampHaloJob(k, pal)
      );
      loaded.add(group);
    } else if (group === 'plaza') {
      jobs.push(
        ...buildTerrainSpriteJobs(k, pal),
        ...buildBuildingSpriteJobs(k, pal, isChristmas)
      );
      if (isChristmas) {
        jobs.push(...buildSnowTerrainSpriteJobs(k, pal));
      }
      loaded.add(group);
    } else if (group === 'festive') {
      if (isChristmas) {
        jobs.push(...buildFestiveSpriteJobs(k, pal));
      }
      loaded.add(group);
    } else if (group === 'arcade') {
      jobs.push(...buildArcadeSpriteJobs(k, pal));
      loaded.add(group);
    } else if (group === 'callejon') {
      jobs.push(...buildCallejonSpriteJobs(k, pal, isChristmas));
      if (!loaded.has('plaza')) {
        jobs.push(...buildTerrainSpriteJobs(k, pal));
        if (isChristmas) jobs.push(...buildSnowTerrainSpriteJobs(k, pal));
      }
      loaded.add(group);
    }
  }

  if (jobs.length > 0) {
    await Promise.all(jobs);
  }
};

/**
 * Wrapper compatible para cargar todos los grupos de una vez.
 */
export const loadAllSprites = (k, opts = {}) =>
  loadSpritesByGroup(k, {
    ...opts,
    groups: ['core', 'plaza', 'festive', 'arcade'],
  });
