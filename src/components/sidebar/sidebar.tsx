import Image from "next/image";
import "./sidebar.css";
import logo from "../../../public/logo.svg";

export default function Sidebar() {
  return (
    <section className="sidebar">
      <div className="sidebar__top-line flex">
        <Image src={logo} alt="Logo" width={38} height={38} />
        <div className="flex-col titles-wrapper">
          <h2 className="sidebar__top-line__title">MetricFlow</h2>
          <div className="sidebar__top-line__subtitle eyebrow">
            BUSINESS ANALYTICS
          </div>
        </div>
      </div>

      <div className="sidebar__navs workspace flex-col">
        <h4 className="eyebrow">Workspace</h4>

        <a href="#" className="sidebar__navs__nav active">
          {/* <Image
            src="/icons/dashboard.svg"
            alt="Dashboard"
            width={20}
            height={20}
          /> */}
          <span>Overview</span>
        </a>

        <a href="#" className="sidebar__navs__nav">
          {/* <Image
            src="/icons/dashboard.svg"
            alt="Dashboard"
            width={20}
            height={20}
          /> */}
          <span>Orders</span>
        </a>

        <a href="#" className="sidebar__navs__nav">
          {/* <Image
            src="/icons/dashboard.svg"
            alt="Dashboard"
            width={20}
            height={20}
          /> */}
          <span>Customers</span>
        </a>

        <a href="#" className="sidebar__navs__nav">
          {/* <Image
            src="/icons/dashboard.svg"
            alt="Dashboard"
            width={20}
            height={20}
          /> */}
          <span>Analytics</span>
        </a>
      </div>

      <div className="sidebar__navs preferences flex-col">
        <h4 className="eyebrow">Preferences</h4>

        <a href="#" className="sidebar__navs__nav ">
          <span>Settings</span>
        </a>
      </div>

      <div className="sidebar__foot">
        <div className="sidebar__profile">
          <div className="sidebar__profile__avatar" aria-hidden="true">
            JD
          </div>
          <div className="sidebar__profile__info">
            <strong className="sidebar__profile__name">Jordan Davis</strong>
            <span className="sidebar__profile__role">Business owner</span>
          </div>
          <button
            className="sidebar__profile__menu"
            type="button"
            aria-label="Profile options"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
    </section>
  );
}
