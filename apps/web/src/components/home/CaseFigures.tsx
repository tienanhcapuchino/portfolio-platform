import type { Locale } from '@/lib/config';

const tr = (locale: Locale, en: string, vi: string) => (locale === 'en' ? en : vi);

export type CaseFigureId = 'mqtt' | 'nvr' | 'factory';

export function isCaseFigure(value: string | null | undefined): value is CaseFigureId {
  return value === 'mqtt' || value === 'nvr' || value === 'factory';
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
    return (
      <div
        className="dg pages rv in"
        role="img"
        aria-label={tr(
          locale,
          'Before: about 500 pages of 32 records read from the recorder. Now: one database query plus the newest records.',
          'Trước: khoảng 500 trang, mỗi trang 32 bản ghi. Giờ: một truy vấn database cộng phần mới nhất.',
        )}
      >
        <p className="dg-k">
          {tr(
            locale,
            'Before: about 500 pages from the recorder, 32 records each',
            'Trước: khoảng 500 trang từ đầu ghi, mỗi trang 32 bản ghi',
          )}
        </p>
        <div className="dg-pages" aria-hidden="true" />
        <p className="dg-k">
          {tr(
            locale,
            'Now: one database query, plus the newest records from the recorder',
            'Giờ: một truy vấn database, cộng phần mới nhất từ đầu ghi',
          )}
        </p>
        <div className="dg-now" aria-hidden="true">
          <i />
          <i />
        </div>
      </div>
    );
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
