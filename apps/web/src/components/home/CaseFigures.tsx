import type { Locale } from '@/lib/config';

const tr = (locale: Locale, en: string, vi: string) => (locale === 'en' ? en : vi);

export type CaseFigureId = 'mqtt' | 'nvr' | 'factory';

/* The camera case, from its case study: the recorder gives 32 records a page, a report over many days took about 500 pages,
   and 30 days of history are now kept in the database; only what is newer than the last sync is read from the recorder. */
const PAGES_ACROSS = 50;
const PAGES_DOWN = 10;
const SYNCED_DAYS = 30;

export function isCaseFigure(value: string | null | undefined): value is CaseFigureId {
  return value === 'mqtt' || value === 'nvr' || value === 'factory';
}

/**
 * Before and now of the camera report (lot 14, concept C): 500 squares for the pages that were read, and for today the 30 days
 * in the database next to a signal for the newest records. The pictures repeat what the words say, so they are hidden from
 * screen readers; the signal is a drawing, no live feed.
 */
function CameraReport({ locale }: { readonly locale: Locale }) {
  return (
    <div className="dg pages nv rv in">
      <div className="nv-card">
        <p className="nv-k">{tr(locale, 'Before', 'Trước đây')}</p>
        <p className="nv-v">{tr(locale, 'About 500 pages', 'Khoảng 500 trang')}</p>
        <p className="nv-p">
          {tr(
            locale,
            'Reports covering longer periods took several minutes to fetch from the recorder.',
            'Khi lập báo cáo cho nhiều ngày, hệ thống phải đọc từng trang dữ liệu từ đầu ghi, mất đến vài phút.',
          )}
        </p>
        <div className="nv-fig">
          <p className="nv-cap">{tr(locale, 'Each square is one page', 'Mỗi ô là một trang')}</p>
          <svg
            className="nv-grid"
            viewBox={`0 0 ${PAGES_ACROSS * 10 - 3} ${PAGES_DOWN * 10 - 3}`}
            aria-hidden="true"
            focusable="false"
          >
            <pattern id="nv-page" width="10" height="10" patternUnits="userSpaceOnUse">
              <rect width="7" height="7" rx="1" fill="currentColor" />
            </pattern>
            <rect width="100%" height="100%" fill="url(#nv-page)" />
          </svg>
        </div>
      </div>
      <div className="nv-card now dk">
        <p className="nv-k">{tr(locale, 'Now', 'Hiện tại')}</p>
        <p className="nv-v">{tr(locale, '1 query + live data', '1 truy vấn + dữ liệu mới')}</p>
        <p className="nv-p">
          {tr(
            locale,
            'One query covers the synced history. The recorder supplies only the records added since the last sync.',
            'Chỉ cần một truy vấn để lấy lịch sử đã đồng bộ, rồi đọc thêm từ đầu ghi các bản ghi phát sinh sau lần đồng\u00a0bộ cuối.',
          )}
        </p>
        <div className="nv-fig nv-sources">
          <p className="nv-cap">PostgreSQL</p>
          <p className="nv-cap new">{tr(locale, 'Live from NVR', 'Từ đầu ghi')}</p>
          <div className="nv-days" aria-hidden="true">
            {Array.from({ length: SYNCED_DAYS }, (_, day) => (
              <i key={day} />
            ))}
          </div>
          <div className="new">
            <svg
              className="nv-signal"
              viewBox="0 0 150 43"
              preserveAspectRatio="xMinYMid meet"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M0 22H22l5-7 6 14 5-7H62l6-18 9 35 8-17H111l5-8 6 16 6-8H145"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <circle cx="145" cy="22" r="4" fill="currentColor" />
            </svg>
          </div>
          <p className="nv-note">{tr(locale, '30 days of history', 'Lịch sử 30 ngày')}</p>
          <p className="nv-note new">{tr(locale, 'Newest records', 'Bản ghi mới nhất')}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * The three diagrams of the home cases, copied from the prototype v7 (decision of the owner: drawn in code, the same for both
 * languages apart from the words). They are the picture of the project, not content of the admin: the project only chooses which
 * one it shows (`showcase.caseFigure`).
 */
export function CaseFigure({
  figure,
  locale,
}: {
  readonly figure: CaseFigureId;
  readonly locale: Locale;
}) {
  if (figure === 'mqtt') {
    return (
      <div
        className="dg two"
        role="img"
        aria-label={tr(
          locale,
          'Before: Android app, cabinets and my back end are all clients of Mosquitto. After: the broker runs inside my back end.',
          'Trước: app Android, tủ và back end đều là client của Mosquitto. Sau: broker chạy bên trong back end.',
        )}
      >
        <div className="dg-h">
          <p className="dg-k">
            {tr(
              locale,
              'With Mosquitto, my back end is one more client',
              'Dùng Mosquitto, back end chỉ là thêm một client',
            )}
          </p>
          <div className="dg-row">
            <ul className="dg-l">
              <li>{tr(locale, 'Android app', 'App Android')}</li>
              <li>{tr(locale, 'Cabinets', 'Tủ')}</li>
              <li>{tr(locale, 'My back end', 'Back end của tôi')}</li>
            </ul>
            <span className="dg-j" aria-hidden="true" />
            <b className="dg-b">Mosquitto</b>
          </div>
        </div>
        <div className="dg-h mine dk">
          <p className="dg-k">
            {tr(
              locale,
              'What I built: the broker lives inside my back end',
              'Cái tôi làm: broker nằm trong back end',
            )}
          </p>
          <div className="dg-row">
            <ul className="dg-l">
              <li>{tr(locale, 'Android app', 'App Android')}</li>
              <li>{tr(locale, 'Cabinets', 'Tủ')}</li>
            </ul>
            <span className="dg-j" aria-hidden="true" />
            <b className="dg-b on">
              {tr(locale, 'My back end', 'Back end của tôi')}
              <small>{tr(locale, 'MQTT broker inside', 'có MQTT broker bên trong')}</small>
            </b>
          </div>
        </div>
      </div>
    );
  }
  if (figure === 'nvr') {
    return <CameraReport locale={locale} />;
  }
  return (
    <div
      className="dg"
      role="img"
      aria-label={tr(
        locale,
        'Orders come from the customer ERP or our own order screen into our ERP server. It checks stock in the WMS, sends work to the MES and saves the customer photo in Camera AI Tracking. Robots then deliver the gift.',
        'Đơn đến từ ERP của khách hoặc màn hình đặt đơn của chúng tôi, vào server ERP. Server kiểm tồn kho ở WMS, giao việc cho MES và lưu ảnh khách vào Camera AI Tracking. Sau đó robot giao quà.',
      )}
    >
      <p className="dg-k">
        {tr(
          locale,
          'One order, from two sources to the customer',
          'Một đơn, từ hai nguồn đến tay khách',
        )}
      </p>
      <div className="dg-flow five">
        <span className="dg-st">
          <span className="dg-n">
            {tr(locale, 'Customer ERP', 'ERP của khách')}
            <small>{tr(locale, 'sends orders in', 'gửi đơn sang')}</small>
          </span>
          <span className="dg-n">
            {tr(locale, 'Our ERP screen', 'Giao diện ERP')}
            <small>{tr(locale, 'orders typed in', 'nhập đơn tại đây')}</small>
          </span>
        </span>
        <span className="dg-fan" aria-hidden="true">
          <i />
          <i />
          <b />
        </span>
        <span className="dg-n on">
          {tr(locale, 'Our ERP server', 'Server ERP của chúng tôi')}
          <small>{tr(locale, 'on site, REST API', 'tại chỗ, REST API')}</small>
        </span>
        <span className="dg-fan out" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="dg-st">
          <span className="dg-n">
            Camera AI<small>{tr(locale, 'photo', 'ảnh khách')}</small>
          </span>
          <span className="dg-n">
            MES<small>{tr(locale, 'production', 'sản xuất')}</small>
          </span>
          <span className="dg-n">
            WMS<small>{tr(locale, 'stock', 'tồn kho')}</small>
          </span>
        </span>
      </div>
      <p className="dg-then">
        {tr(
          locale,
          'When the order is done, MES and WMS send an AMR and a humanoid robot with the gift.',
          'Đơn xong, MES và WMS điều xe AMR và robot humanoid mang quà tới khách.',
        )}
      </p>
    </div>
  );
}
