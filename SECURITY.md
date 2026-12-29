# Security Policy

DirençLab runs strictly client-side in the browser and does not transmit user stock or calculation data to any remote server.

## Reporting a Vulnerability

If you discover a security issue (for example, HTML/CSV escaping issues, dependency vulnerabilities, or unsafe input handling), please open a private security advisory on GitHub or contact the maintainer **Bilal Kurtul** directly before publishing exploit details.

## Scope Notes

- All imported CSV and JSON files are validated and normalized locally before entering application state.
- Exported HTML reports escape user-provided text fields prior to embedding.
