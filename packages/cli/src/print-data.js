import { identifier } from 'safe-identifier'
import getCompiler from './get-compiler.js'
import printUMD from './print-umd.js'

/** Prints the JSON data that `getData` picks from the compiler of each locale. */
export default function printDataModule(args, umdName, getData) {
  const MakePlural = getCompiler(args)
  const { dts, json, locale, maxRepeat, umd } = args
  const locales =
    locale.length === 0 ? Object.keys(MakePlural.rules.cardinal) : locale.sort()

  const localesByData = {}
  for (const lc of locales) {
    const mpc = new MakePlural(lc)
    mpc.compile()
    mpc.test()
    const data = JSON.stringify(getData(mpc))
    const id = identifier(lc)
    const prev = localesByData[data]
    if (prev) prev.push(id)
    else localesByData[data] = [id]
  }

  let str = ''
  let commonId = 'a'
  const entries = []
  for (const [data, locales] of Object.entries(localesByData)) {
    if (!dts && !json && locales.length > maxRepeat && commonId <= 'z') {
      str += `const ${commonId} = ${data};\n`
      for (const lc of locales) entries.push({ lc, data: commonId })
      commonId = String.fromCharCode(commonId.charCodeAt(0) + 1)
    } else {
      for (const lc of locales) entries.push({ lc, data })
    }
  }
  entries.sort((a, b) => (a.lc < b.lc ? -1 : 1))
  if (str) str += '\n'

  if (json) {
    const pairs = entries.map(
      ({ lc, data }) => `${JSON.stringify(lc)}: ${data}`
    )
    str = '{\n' + pairs.join(',\n') + '\n}\n'
  } else if (dts) {
    for (const { lc, data } of entries) str += `export const ${lc}: ${data};\n`
  } else if (umd) {
    const cm = entries.map(({ lc, data }) => `${lc}: ${data}`)
    str += printUMD(umdName, cm.join(',\n')) + '\n'
  } else {
    for (const { lc, data } of entries) str += `export const ${lc} = ${data};\n`
  }
  return str
}
