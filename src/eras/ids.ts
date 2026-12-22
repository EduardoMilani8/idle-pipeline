// The id of each era, as saves store it (state.era, state.results). Never
// change one: old saves would no longer find their era. Kept in a file of its
// own so modules can name an era without importing its rules.
export const ERA_IDS = {
  materia: 'materia',
  transistor: 'transistor',
  cpu: 'cpu',
  memoria: 'memoria',
  computador: 'computador',
  rede: 'rede',
  datacenter: 'datacenter',
  ia: 'ia',
  cidade: 'cidade',
  continente: 'continente',
  planeta: 'planeta',
  orbita: 'orbita',
} as const;
