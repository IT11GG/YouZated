import { readFileSync } from 'node:fs';
import { basename, resolve, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { globSync } from 'glob';
import { Project } from 'ts-morph';

const __dirname = dirname(fileURLToPath(import.meta.url));
const globalProject = new Project({
  tsConfigFilePath: resolve(__dirname, '..', 'tsconfig.json'),
  skipAddingFilesFromTsConfig: true,
  skipLoadingLibFiles: true,
  skipFileDependencyResolution: true,
});

export const i18nImporter = () => {
  const srcPath = resolve(__dirname, '..', 'src');
  const plugins = globSync(['src/i18n/resources/*.json']).map((path) => {
    const nameWithExt = basename(path);
    const name = nameWithExt.replace(extname(nameWithExt), '');
    const resource = JSON.parse(readFileSync(path, 'utf8')) as {
      language?: { 'name'?: string; 'local-name'?: string };
    };

    return {
      name,
      path,
      metadata: {
        name: resource.language?.name ?? name,
        localName: resource.language?.['local-name'] ?? name,
      },
    };
  });

  const src = globalProject.createSourceFile(
    'vm:i18n',
    (writer) => {
      writer.writeLine(
        `export const availableLanguages = ${JSON.stringify(plugins.map(({ name }) => name))};`,
      );
      writer.writeLine('export const languageMetadata = {');
      for (const { name, metadata } of plugins) {
        writer.writeLine(
          `  ${JSON.stringify(name)}: ${JSON.stringify(metadata)},`,
        );
      }
      writer.writeLine('};');
      writer.blankLine();
      writer.writeLine('const languageImporters = {');
      for (const { name, path } of plugins) {
        const absolutePath = resolve(srcPath, '..', path).replace(/\\/g, '/');
        writer.writeLine(
          `  ${JSON.stringify(name)}: () => import('${absolutePath}'),`,
        );
      }
      writer.writeLine('};');
      writer.blankLine();
      writer.writeLine(
        'export const languageResources = async (languages) => {',
      );
      writer.writeLine('  const entries = await Promise.all(');
      writer.writeLine('    [...new Set(languages)]');
      writer.writeLine(
        '      .filter((language) => Object.hasOwn(languageImporters, language))',
      );
      writer.writeLine('      .map(async (language) => {');
      writer.writeLine('        const importer = languageImporters[language];');
      writer.writeLine('        const mod = await importer();');
      writer.writeLine(
        '        return { [language]: { translation: mod.default } };',
      );
      writer.writeLine('      }),');
      writer.writeLine('  );');
      writer.writeLine('  return Object.assign({}, ...entries);');
      writer.writeLine('};');
      writer.blankLine();
    },
    { overwrite: true },
  );

  return src.getText();
};
