import { CIDADE_BALANCE } from '../src/eras/cidade/balance';
export const SPECS: Record<string, any> = {
  cidade: {
    balance: CIDADE_BALANCE, setup: 'cidadeSetup',
    params: {
      'homes.baseCost': [10, 60], 'homes.costGrowth': [2.5, 7], 'plants.baseCost': [10, 80], 'plants.costGrowth': [1.5, 3.2],
      'battery.baseCost': [100, 10000], 'battery.costGrowth': [8, 200], 'smartGrid.baseCost': [50, 10000], 'smartGrid.costGrowth': [8, 200],
      'lastMile.baseCost': [50, 10000], 'lastMile.costGrowth': [10, 600], 'edge.baseCost': [100, 20000], 'edge.costGrowth': [10, 600],
      'services.baseCost': [15, 150], 'services.costGrowth': [1.7, 3],
    },
    spread: { 'cidade.bairros': 11, 'cidade.baterias': 3, 'cidade.rede': 3, 'cidade.milha': 3, 'cidade.borda': 3, 'cidade.usinas': 14, 'cidade.servicos': 14 },
  },
};
