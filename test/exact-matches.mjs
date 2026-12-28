import { expect } from 'chai'
import cardinalData from 'cldr-core/supplemental/plurals.json' with { type: 'json' }
import ordinalData from 'cldr-core/supplemental/ordinals.json' with { type: 'json' }
import { identifier } from 'safe-identifier'

import { Compiler } from 'make-plural-compiler/src/compiler.js'
import { getExactMatches } from 'make-plural-compiler/src/exact-matches.js'
import * as ExactMatches from 'make-plural/exactMatches'
import * as Categories from 'make-plural/pluralCategories'
import * as Plurals from 'make-plural/plurals'

const integers = Array.from({ length: 1100 }, (_, i) => String(i)).concat(
  '1000000',
  '1000001',
  '2000000'
)
const decimals = Array.from({ length: 300 }, (_, i) => (i / 10).toFixed(1))

/** Finds the values that `getCategory` puts in `category`, or `null` if some are not 0, 1 or 2. */
function findExactMatches(getCategory, category, values) {
  const matches = new Set()
  for (const value of values) {
    if (getCategory(value) !== category) continue
    if (![0, 1, 2].includes(Number(value))) return null
    matches.add(Number(value))
  }
  return Array.from(matches).sort()
}

describe('Exact matches', () => {
  describe('getExactMatches()', () => {
    it('should include both integers and decimals', () => {
      const rule = 'n = 1 @integer 1 @decimal 1.0, 1.00, 1.000, 1.0000'
      expect(getExactMatches('cardinal', rule)).to.deep.equal({
        integer: [1],
        number: [1]
      })
    })

    it('should leave out numbers if a decimal is not matched', () => {
      const rule = 'i = 0,1 @integer 0, 1 @decimal 0.0~1.5'
      expect(getExactMatches('cardinal', rule)).to.deep.equal({
        integer: [0, 1]
      })
    })

    it('should support categories with no integers', () => {
      const rule = 'v != 0 @decimal 0.0~1.5, 10.0, 100.0, …'
      expect(getExactMatches('cardinal', rule)).to.deep.equal({ integer: [] })
    })

    it('should not match larger, unlimited or compact values', () => {
      for (const samples of ['3', '2~4', '1, 21, …', '1c6'])
        expect(getExactMatches('cardinal', `@integer ${samples}`)).to.equal(
          null
        )
    })

    it('should only consider integers for ordinals', () => {
      expect(getExactMatches('ordinal', 'i = 1 @integer 1')).to.deep.equal({
        integer: [1]
      })
    })
  })

  describe('Compiler#exactMatches', () => {
    it('should be filled by compile()', () => {
      Compiler.load(cardinalData, ordinalData)
      const mpc = new Compiler('fr', { cardinals: true, ordinals: true })
      expect(mpc.exactMatches).to.deep.equal({ cardinal: {}, ordinal: {} })
      mpc.compile()
      expect(mpc.exactMatches).to.deep.equal({
        cardinal: { one: { integer: [0, 1] } },
        ordinal: { one: { integer: [1] } }
      })
    })
  })

  describe('Output matches the plural functions', () => {
    for (const locale in cardinalData.supplemental['plurals-type-cardinal']) {
      it(locale, () => {
        const lc = identifier(locale)
        for (const type of ['cardinal', 'ordinal']) {
          const getCategory = n => Plurals[lc](n, type === 'ordinal')
          const expected = {}
          for (const category of Categories[lc][type]) {
            const find = values =>
              findExactMatches(getCategory, category, values)
            const integer = find(integers)
            if (!integer) continue
            expected[category] = { integer }
            const number =
              type === 'cardinal' && find([...integers, ...decimals])
            if (number) expected[category].number = number
          }
          expect(ExactMatches[lc][type]).to.deep.equal(expected)
        }
      })
    }
  })
})
