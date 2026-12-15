import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

const forbid = (...layers) => ({
  'no-restricted-imports': ['error', { patterns: layers.map((l) => ({ regex: `/${l}/`, message: `This layer must not depend on ${l}.` })) }],
})

export default defineConfig([
  globalIgnores(['dist']),
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['src/domain/**'], rules: forbid('application', 'infrastructure', 'presentation') },
  { files: ['src/application/**'], rules: forbid('infrastructure', 'presentation') },
  { files: ['src/infrastructure/**'], rules: forbid('presentation') },
  { files: ['src/presentation/**'], rules: forbid('infrastructure') },
])
