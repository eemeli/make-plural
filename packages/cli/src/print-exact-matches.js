import printDataModule from './print-data.js'

export default function printExactMatchesModule(args) {
  return printDataModule(args, 'exactMatches', mpc => mpc.exactMatches)
}
