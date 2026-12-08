"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clapperboard, Film, Play } from "lucide-react";

export default function HomeHeroMovies({ movies = [] }) {
  const featured = movies.filter(movie => movie?.youtubeId).slice(0, 8);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (featured.length < 2) return;
    const timer = window.setInterval(() => {
      setActive(current => (current + 1) % featured.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [featured.length]);

  const movie = featured[active];
  return <div className="movies-home-art movies-hero-rotator" aria-label="Featured Videa movies">
    <div className="movies-art-glow"/>
    <div className="movies-art-orbit movies-art-orbit-one"/>
    <div className="movies-art-orbit movies-art-orbit-two"/>
    <div className="movies-art-backdrop"><span>RWANDA</span><small>MADE OF STORIES</small></div>
    <div className="movies-hero-slides" aria-live="polite">
      {movie ? <Link href={"/watch/"+movie._id} className="movies-hero-slide" key={String(movie._id)}>
        <img src={"https://img.youtube.com/vi/"+movie.youtubeId+"/hqdefault.jpg"} alt={movie.title || "Featured Rwandan movie"} />
        <div className="movies-hero-slide-shade"/>
        <div className="movies-hero-slide-top"><span><i/> FEATURED ON VIDEA</span><span>{String(active+1).padStart(2,"0")} / {String(featured.length).padStart(2,"0")}</span></div>
        <div className="movies-hero-slide-copy"><small>{movie.genre || "RWANDAN CINEMA"}{movie.releaseYear ? " · "+movie.releaseYear : ""}</small><strong>{movie.title}</strong><span>Watch movie <ArrowRight size={14}/></span></div>
        <span className="movies-hero-play"><Play size={22} fill="currentColor"/></span>
      </Link> : <div className="movies-hero-slide movies-hero-fallback">
        <Clapperboard size={48}/><strong>RWANDA</strong><span>Stories on screen</span>
      </div>}
    </div>
    {featured.length > 1 && <div className="movies-hero-pagination" aria-label="Featured movie slides">
      {featured.map((item,index)=><button type="button" key={String(item._id)} onClick={()=>setActive(index)} className={index===active?"is-active":""} aria-label={"Show "+item.title} aria-current={index===active?"true":undefined}/>)}
    </div>}
    <div className="movies-art-tag"><Film size={15}/> Rwandan Cinema</div>
  </div>;
}
