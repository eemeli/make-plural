import printDataModule from './print-data.js'

export default function printExamplesModule(args) {
  return printDataModule(args, 'pluralCategories', mpc => mpc.examples)
}
