# syntax=docker/dockerfile:1
# Build context: the repository root. The nightly backup (ADR-0049): pg_dump of the same major version as the server
# of the host, restic and the scheduler supercronic. Both downloads are checked against the SHA-256 of their release.
FROM postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325 AS fetch
ADD --checksum=sha256:0ccd9fa7885074a24603b051e01bf9bd8b5e45d6a1791e9d9887e9e9372107f7 https://github.com/restic/restic/releases/download/v0.20.0/restic_0.20.0_linux_amd64.bz2 /tmp/restic.bz2
ADD --checksum=sha256:e618162b8c48b42027460defcfebf68349011c99c65e263a9965623a035be48f https://github.com/aptible/supercronic/releases/download/v0.2.52/supercronic-linux-amd64 /tmp/supercronic
RUN bunzip2 /tmp/restic.bz2 && chmod 0755 /tmp/restic /tmp/supercronic

FROM postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325
LABEL io.portfolio.project="portfolio"
# gosu only serves the start of a database server, which this container never runs.
RUN rm -f /usr/local/bin/gosu
COPY --from=fetch /tmp/restic /tmp/supercronic /usr/local/bin/
COPY --chmod=0755 deploy/backup /opt/backup
# The crontab is in UTC; restic keeps its cache in the tmpfs; small packs (backup.sh).
ENV TZ=UTC HOME=/tmp RESTIC_CACHE_DIR=/tmp/restic-cache RESTIC_PACK_SIZE=8
# The uid of rustfs, which owns the files of the media volume this container reads.
USER 10001:10001
ENTRYPOINT ["/opt/backup/start.sh"]
CMD []
