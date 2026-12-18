import type { Locale } from "@/lib/i18n"

type MapCopy = {
  title: string
  description: string
  rail: string
  bus: string
  bike: string
  railway: string
  route: string
  provider: string
  selectRailway: string
  selectRoute: string
  searchPlaceholder: string
  loading: string
  error: string
  emptyTitle: string
  emptyDescription: string
  noCoordinates: string
  legend: string
  statusNormal: string
  statusDelayed: string
  statusSuspended: string
  busStop: string
  liveBus: string
  bikeStation: string
  station: string
  refresh: string
  liveHint: string
  bikesAvailable: string
  docksAvailable: string
  operator: string
  updated: string
  plotted: string
  liveTrain: string
  onTime: string
  delayLabel: string
  statusLabel: string
  minutesShort: string
  destination: string
  trainType: string
  atStation: string
  betweenStations: string
  noLiveTrains: string
  showTrains: string
}

const copies: Record<Locale, MapCopy> = {
  vi: {
    title: "Bản đồ giao thông trực tiếp", description: "Xem ga tàu, điểm dừng xe buýt và trạm xe đạp trên bản đồ theo thời gian thực.",
    rail: "Đường sắt", bus: "Xe buýt", bike: "Xe đạp", railway: "Tuyến đường sắt", route: "Tuyến xe buýt", provider: "Nhà cung cấp",
    selectRailway: "Chọn tuyến đường sắt", selectRoute: "Chọn tuyến xe buýt", searchPlaceholder: "Lọc theo từ khóa...",
    loading: "Đang tải dữ liệu bản đồ...", error: "Không thể tải dữ liệu bản đồ.", emptyTitle: "Chọn dữ liệu để hiển thị",
    emptyDescription: "Chọn một tuyến hoặc nhà cung cấp để hiển thị các điểm lên bản đồ.", noCoordinates: "ODPT không cung cấp tọa độ cho lựa chọn này.",
    legend: "Chú giải", statusNormal: "Bình thường", statusDelayed: "Chậm trễ", statusSuspended: "Tạm dừng",
    busStop: "Điểm dừng", liveBus: "Xe đang chạy", bikeStation: "Trạm xe đạp", station: "Ga",
    refresh: "Làm mới", liveHint: "Vị trí xe buýt tự động cập nhật mỗi 30 giây.",
    bikesAvailable: "Xe khả dụng", docksAvailable: "Chỗ trả trống", operator: "Nhà vận hành", updated: "Cập nhật", plotted: "điểm trên bản đồ",
    liveTrain: "Tàu đang chạy", onTime: "Đúng giờ", delayLabel: "Trễ", statusLabel: "Tình trạng", minutesShort: "phút", destination: "Điểm đến", trainType: "Loại tàu",
    atStation: "Đang ở ga", betweenStations: "Giữa hai ga", noLiveTrains: "Tuyến này chưa có dữ liệu tàu thời gian thực.", showTrains: "Hiện tàu thời gian thực",
  },
  en: {
    title: "Live transit map", description: "See train stations, bus stops, and bike-share docks on a real-time map.",
    rail: "Rail", bus: "Bus", bike: "Bike", railway: "Railway line", route: "Bus route", provider: "Provider",
    selectRailway: "Select a railway line", selectRoute: "Select a bus route", searchPlaceholder: "Filter by keyword...",
    loading: "Loading map data...", error: "Unable to load map data.", emptyTitle: "Choose data to display",
    emptyDescription: "Pick a line or provider to plot points on the map.", noCoordinates: "ODPT provides no coordinates for this selection.",
    legend: "Legend", statusNormal: "Normal", statusDelayed: "Delayed", statusSuspended: "Suspended",
    busStop: "Bus stop", liveBus: "Live vehicle", bikeStation: "Bike station", station: "Station",
    refresh: "Refresh", liveHint: "Bus positions refresh automatically every 30 seconds.",
    bikesAvailable: "Bikes available", docksAvailable: "Docks free", operator: "Operator", updated: "Updated", plotted: "points plotted",
    liveTrain: "Live train", onTime: "On time", delayLabel: "Delayed", statusLabel: "Status", minutesShort: "min", destination: "Destination", trainType: "Train type",
    atStation: "At station", betweenStations: "Between stations", noLiveTrains: "This line has no real-time train feed.", showTrains: "Show live trains",
  },
  ja: {
    title: "リアルタイム交通マップ", description: "駅、バス停、シェアサイクルポートをリアルタイムの地図で確認できます。",
    rail: "鉄道", bus: "バス", bike: "自転車", railway: "路線", route: "バス路線", provider: "事業者",
    selectRailway: "路線を選択", selectRoute: "バス路線を選択", searchPlaceholder: "キーワードで絞り込み...",
    loading: "地図データを読み込み中...", error: "地図データを読み込めません。", emptyTitle: "表示するデータを選択",
    emptyDescription: "路線または事業者を選ぶと地図に表示されます。", noCoordinates: "この選択に対する座標はODPTから提供されていません。",
    legend: "凡例", statusNormal: "平常運転", statusDelayed: "遅延", statusSuspended: "運休",
    busStop: "バス停", liveBus: "走行中の車両", bikeStation: "サイクルポート", station: "駅",
    refresh: "更新", liveHint: "バスの位置は30秒ごとに自動更新されます。",
    bikesAvailable: "利用可能な自転車", docksAvailable: "返却可能な台数", operator: "事業者", updated: "更新", plotted: "件を地図に表示",
    liveTrain: "走行中の列車", onTime: "定刻", delayLabel: "遅延", statusLabel: "状況", minutesShort: "分", destination: "行先", trainType: "種別",
    atStation: "停車中", betweenStations: "駅間を走行中", noLiveTrains: "この路線にリアルタイム列車情報はありません。", showTrains: "リアルタイム列車を表示",
  },
  "zh-CN": {
    title: "实时交通地图", description: "在实时地图上查看车站、公交站点和共享单车站点。",
    rail: "铁路", bus: "公交", bike: "单车", railway: "铁路线路", route: "公交线路", provider: "供应商",
    selectRailway: "选择铁路线路", selectRoute: "选择公交线路", searchPlaceholder: "按关键词筛选...",
    loading: "正在加载地图数据...", error: "无法加载地图数据。", emptyTitle: "选择要显示的数据",
    emptyDescription: "选择线路或供应商即可在地图上显示。", noCoordinates: "ODPT 未提供此选择的坐标。",
    legend: "图例", statusNormal: "正常", statusDelayed: "晚点", statusSuspended: "暂停运营",
    busStop: "公交站点", liveBus: "运行中车辆", bikeStation: "单车站点", station: "车站",
    refresh: "刷新", liveHint: "公交车位置每30秒自动刷新。",
    bikesAvailable: "可用车辆", docksAvailable: "空余车位", operator: "运营商", updated: "更新", plotted: "个点已标注",
    liveTrain: "运行中列车", onTime: "准点", delayLabel: "晚点", statusLabel: "状态", minutesShort: "分钟", destination: "终点站", trainType: "列车类型",
    atStation: "停靠中", betweenStations: "区间运行中", noLiveTrains: "该线路没有实时列车数据。", showTrains: "显示实时列车",
  },
  ko: {
    title: "실시간 교통 지도", description: "역, 버스 정류장, 자전거 대여소를 실시간 지도에서 확인하세요.",
    rail: "철도", bus: "버스", bike: "자전거", railway: "철도 노선", route: "버스 노선", provider: "공급자",
    selectRailway: "철도 노선 선택", selectRoute: "버스 노선 선택", searchPlaceholder: "키워드로 필터링...",
    loading: "지도 데이터를 불러오는 중...", error: "지도 데이터를 불러올 수 없습니다.", emptyTitle: "표시할 데이터를 선택하세요",
    emptyDescription: "노선이나 공급자를 선택하면 지도에 표시됩니다.", noCoordinates: "이 선택에 대한 좌표가 ODPT에 없습니다.",
    legend: "범례", statusNormal: "정상", statusDelayed: "지연", statusSuspended: "운행 중단",
    busStop: "버스 정류장", liveBus: "운행 중 차량", bikeStation: "자전거 대여소", station: "역",
    refresh: "새로 고침", liveHint: "버스 위치는 30초마다 자동으로 갱신됩니다.",
    bikesAvailable: "이용 가능 자전거", docksAvailable: "반납 가능 공간", operator: "운영사", updated: "업데이트", plotted: "개 지점 표시",
    liveTrain: "운행 중 열차", onTime: "정시", delayLabel: "지연", statusLabel: "상태", minutesShort: "분", destination: "행선", trainType: "열차 종류",
    atStation: "정차 중", betweenStations: "역 사이 운행 중", noLiveTrains: "이 노선은 실시간 열차 데이터가 없습니다.", showTrains: "실시간 열차 표시",
  },
  "pt-BR": {
    title: "Mapa de transporte ao vivo", description: "Veja estações, pontos de ônibus e estações de bicicletas em um mapa em tempo real.",
    rail: "Trem", bus: "Ônibus", bike: "Bicicleta", railway: "Linha ferroviária", route: "Linha de ônibus", provider: "Fornecedor",
    selectRailway: "Selecione uma linha ferroviária", selectRoute: "Selecione uma linha de ônibus", searchPlaceholder: "Filtrar por palavra-chave...",
    loading: "Carregando dados do mapa...", error: "Não foi possível carregar os dados do mapa.", emptyTitle: "Escolha os dados a exibir",
    emptyDescription: "Escolha uma linha ou fornecedor para exibir os pontos no mapa.", noCoordinates: "O ODPT não fornece coordenadas para esta seleção.",
    legend: "Legenda", statusNormal: "Normal", statusDelayed: "Atrasado", statusSuspended: "Suspensa",
    busStop: "Ponto de ônibus", liveBus: "Veículo ao vivo", bikeStation: "Estação de bicicletas", station: "Estação",
    refresh: "Atualizar", liveHint: "As posições dos ônibus são atualizadas a cada 30 segundos.",
    bikesAvailable: "Bicicletas disponíveis", docksAvailable: "Vagas livres", operator: "Operadora", updated: "Atualizado", plotted: "pontos no mapa",
    liveTrain: "Trem ao vivo", onTime: "No horário", delayLabel: "Atrasado", statusLabel: "Situação", minutesShort: "min", destination: "Destino", trainType: "Tipo de trem",
    atStation: "Na estação", betweenStations: "Entre estações", noLiveTrains: "Esta linha não tem dados de trens em tempo real.", showTrains: "Mostrar trens ao vivo",
  },
  fr: {
    title: "Carte des transports en direct", description: "Visualisez les gares, arrêts de bus et stations de vélos sur une carte en temps réel.",
    rail: "Rail", bus: "Bus", bike: "Vélo", railway: "Ligne ferroviaire", route: "Ligne de bus", provider: "Fournisseur",
    selectRailway: "Sélectionnez une ligne ferroviaire", selectRoute: "Sélectionnez une ligne de bus", searchPlaceholder: "Filtrer par mot-clé...",
    loading: "Chargement des données cartographiques...", error: "Impossible de charger les données de la carte.", emptyTitle: "Choisissez les données à afficher",
    emptyDescription: "Choisissez une ligne ou un fournisseur pour afficher les points.", noCoordinates: "ODPT ne fournit pas de coordonnées pour cette sélection.",
    legend: "Légende", statusNormal: "Normal", statusDelayed: "Retardé", statusSuspended: "Suspendue",
    busStop: "Arrêt de bus", liveBus: "Véhicule en direct", bikeStation: "Station de vélos", station: "Gare",
    refresh: "Actualiser", liveHint: "Les positions des bus sont actualisées toutes les 30 secondes.",
    bikesAvailable: "Vélos disponibles", docksAvailable: "Places libres", operator: "Opérateur", updated: "Mis à jour", plotted: "points affichés",
    liveTrain: "Train en direct", onTime: "À l'heure", delayLabel: "Retard", statusLabel: "Statut", minutesShort: "min", destination: "Destination", trainType: "Type de train",
    atStation: "En gare", betweenStations: "Entre deux gares", noLiveTrains: "Cette ligne n'a pas de données de trains en temps réel.", showTrains: "Afficher les trains en direct",
  },
}

export function useMapCopy(locale: Locale) {
  return copies[locale]
}
