# Feature decomposition history

The original 23-feature map was consolidated into seven product areas before implementation. Original contracts are preserved in commit e52d1679cd052923f080aecea00f677fa3f4b870 (docs/features). Old IDs are retired; no tests or implemented features existed at consolidation. Mapping (old → new):

- F01 storage, F08 library, F09 revisions, F18 usage, F19 schema warnings, F20 publishing → F01
- F02 runtime, F06 compatibility → F02
- F04 block, F07 attributes, F21 variations, F22 bindings → F03
- F10 design bridge → F04
- F03 raw import, F11 package, F12 CodePen, F13 provenance → F05
- F05 editor, F17 conversational authoring → F06 (agent orchestration in F07)
- F14 server abilities, F15 client abilities, F16 skill → F07
- F23 shared directory → deferred research, not active feature.

Future directory: distribute immutable versioned packages for local import/fork, private organisation libraries before public discovery, explicit updates, attribution, moderation and advisories. No live remote execution. Preserve source and licence; investigate interoperability before standardising. The first vertical slice deliberately excludes advanced publishing, usage indexing, bindings, directory, integrated chat and build infrastructure. These remain valid subsequent work, not discarded requirements.
