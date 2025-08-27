import './App.css';

// React
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { makeStyles } from '@material-ui/core/styles';

// Graph
import { LineChart, Line, XAxis, YAxis, Legend, CartesianGrid, Tooltip } from 'recharts';

// TextField
import TextField from '@material-ui/core/TextField';
import { format } from 'date-fns'

// Button
import Button from '@material-ui/core/Button';

// Checkbox
import Checkbox from '@material-ui/core/Checkbox';
import FormControlLabel from '@material-ui/core/FormControlLabel';

// Multiple Select
import InputLabel from '@material-ui/core/InputLabel';
import ListItemIcon from '@material-ui/core/ListItemIcon';
import ListItemText from '@material-ui/core/ListItemText';
import MenuItem from '@material-ui/core/MenuItem';
import FormControl from '@material-ui/core/FormControl';
import Select from '@material-ui/core/Select';

// Dialog
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogContentText from '@material-ui/core/DialogContentText';
import DialogTitle from '@material-ui/core/DialogTitle';

// PNG保存
import FileSaver from "file-saver";
import { useCurrentPng } from "recharts-to-png";
import moment from 'moment';

// REST
import axios from 'axios';

// アクセスポイント
const serverProd = process.env.REACT_APP_ACCESS_POINT_URL;
console.log("serverProd = " + serverProd)
const serverStub = 'https://jj7u0x3jnj.execute-api.us-west-2.amazonaws.com/test';

// 自動更新間隔
const autoUpdateInterval = 10000;

// X軸目盛最大数
const displayCount = 10;

// List (Multiple Select) (定義)
const msOptions = [
  '001', '002', '003', '004', '005', '006', '007', '008', '009', '010', '011', '012'
];

// List (LineChart) (定義)
const lcOptionsDefine = [
  {key:'001', val:'rel001', color:'#332288'},
  {key:'002', val:'rel002', color:'#5599BB'},
  {key:'003', val:'rel003', color:'#44AA99'},
  {key:'004', val:'rel004', color:'#117733'},
  {key:'005', val:'rel005', color:'#999933'},
  {key:'006', val:'rel006', color:'#CCBB66'},
  {key:'007', val:'rel007', color:'#CC6677'},
  {key:'008', val:'rel008', color:'#882255'},
  {key:'009', val:'rel009', color:'#AA4499'},
  {key:'010', val:'rel010', color:'#888888'},
  {key:'011', val:'rel011', color:'#FF4B00'},
  {key:'012', val:'rel012', color:'#F6AA00'}
];

// Style (Multiple Select)
const useMultipleSelectStyles = makeStyles((theme) => ({
  formControl: {
    margin: theme.spacing(1),
    width: 500
  },
  indeterminateColor: {
    color: '#f50057'
  },
  selectAllText: {
    fontWeight: 500
  },
  selectedAll: {
    backgroundColor: 'rgba(0, 0, 0, 0.08)',
    '&:hover': {
      backgroundColor: 'rgba(0, 0, 0, 0.08)'
    }
  }
}));

// Style (Multiple Select)
const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
  PaperProps: {
    style: {
      maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
      width: 250
    }
  },
  getContentAnchorEl: null,
  anchorOrigin: {
    vertical: 'bottom',
    horizontal: 'center'
  },
  transformOrigin: {
    vertical: 'top',
    horizontal: 'center'
  },
  variant: 'menu'
};

// Style (TextField)
const useTextFieldStyles = makeStyles((theme) => ({
  formControl: {
    margin: theme.spacing(1),
    width: 150
  }
}));

// Style (Button)
const useButtonStyles = makeStyles((theme) => ({
  formControl: {
    margin: theme.spacing(1),
    width: 75
  }
}));

// Style (Checkbox)
const useCheckboxStyles = makeStyles((theme) => ({
  formControl: {
    margin: theme.spacing(1),
    marginLeft: 15
  }
}));

// X軸表示用ラベルを生成する。
function getDateLabel(date) {
  if (typeof(date) === 'string') {
    // データを文字列で保持する場合
    return date.substring(5, 16); // YYYY-MM-DD HH:MM:SS => MM-DD HH:MM
  } else if (typeof(date) === 'number') {
    // データをUNIX時間で保持する場合
    var d = new Date(date);
    var d1 = d.getMonth() + 1;
    var d2 = d.getDate();
    var d3 = d.getHours();
    var d4 = d.getMinutes();
    if (d1 < 10) { d1 = '0' + d1; }
    if (d2 < 10) { d2 = '0' + d2; }
    if (d3 < 10) { d3 = '0' + d3; }
    if (d4 < 10) { d4 = '0' + d4; }
    return d1 + '/' + d2 + ' ' + d3 + ':' + d4;
  } else {
    return date;
  }
}

// ToolTip表示用ラベルを生成する。
function getTooltipLabel(label, name, value, data) {
  var abs = '';
  for (var i=0; i<data.length; i++) {
    if (label === data[i].date) {
      abs = data[i]['abs'+name];
      break;
    }
  }
  return name + ': rel:' + value + ' (abs:' + abs + ')';
}

function App() {

  // データ(グラフ)更新フック
  const [data, setData] = useState([]);

  // ライン(グラフ)更新フック
  const [lcOptions, setLcOptions] = useState([]);

  // X軸目盛(グラフ)更新フック
  const [lcTicks, setLcTicks] = useState([]);

  // Alert
  const [open, setOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  // カレンダー初期化
  const [today, setToday] = useState(format(new Date(), 'yyyy-MM-dd'));

  // グラフ幅初期化
  const [gw, setGW] = useState(document.body.clientWidth - 40);
  const [gh, setGH] = useState(document.documentElement.clientHeight - 100);
  window.addEventListener('resize', () => {
    setGW(document.body.clientWidth - 40);
    setGH(document.documentElement.clientHeight - 100);
  });

  // データ参照
  const sCond = useRef(null); // 開始日
  const eCond = useRef(null); // 終了日
  const nCond = useRef(null); // メーター番号
  const autoCheck = useRef(null); // 自動更新

  // Style (Multiple Select)
  const msClasses = useMultipleSelectStyles();

  // Style (TextField)
  const tfClasses = useTextFieldStyles();

  // Style (Button)
  const btClasses = useButtonStyles();

  // Style (Checkbox)
  const cbClasses = useCheckboxStyles();

  // 操作/処理 (Multiple Select)
  const [selected, setSelected] = useState(msOptions);
  const isAllSelected = msOptions.length > 0 && selected.length === msOptions.length;
  const msHandleChange = (event) => {
    const value = event.target.value;
    if (value[value.length - 1] === 'all') {
      setSelected(selected.length === msOptions.length ? [] : msOptions);
    } else {
      setSelected(value);
    }
  };

  // 性能ログ出力用
  var sConnTime = 0;
  var sExecTime = 0;

  // 手動更新 (Button)
  const btHandleChange = (event) => {

    var sReq = sCond.current.value.replaceAll('-', ''); // '-'は送信しない
    var eReq = eCond.current.value.replaceAll('-', ''); // '-'は送信しない
    var nReq = nCond.current.value.toString();

    if (event !== null && autoCheck.current.checked) { // event:あり(手動更新)、null(自動更新)
      openAlert('自動更新を停止してから手動更新してください。');

    } else if (nCond.current.value.toString() === '' || sCond.current.value === '' || eCond.current.value === '') {
      openAlert('条件を全て入力してください。');

    } else if (Number(eReq) < Number(sReq)) {
      openAlert('開始日を終了日以前にしてください。');

    } else {
      // グラフデータ取得
      var server = serverProd;
      if (window.location.search === '?mode=stub') {
        server = serverStub;
      }
      sConnTime = (new Date()).getTime(); // 性能ログ出力用
      axios.get(server, { params: {start: sReq, end: eReq, names: nReq } })
      .then((res) => {
        // 性能ログ出力
        sExecTime = (new Date()).getTime();
        console.log("通信時間：" + (sExecTime - sConnTime) + "ms");

        // レスポンスチェック(手動更新のみ)
        if (event !== null) {
          if (res.data === null || res.data === undefined) {
            openAlert('データを取得できませんでした。');
            console.log(res);
            return;
          } else if (res.data.length === 0) {
            openAlert('指定した条件のデータが存在しませんでした。');
            console.log(res);
            return;
          }
        }

        var i, j;

        // ライン更新
        var newLcOptions = [];
        for (i=0; i<lcOptionsDefine.length; i++) {
          if (nCond.current.value.indexOf(lcOptionsDefine[i].key) !== -1) {
            newLcOptions.push(lcOptionsDefine[i]);
          }
        }
        setLcOptions(newLcOptions);

        // データ更新
        var newDatas = [];
        for (i=0; i<res.data.length; i++) {
          var exist = false;
          var date = res.data[i]['date'];
 
          // データ順が日次の昇順であることが保証されていない場合のロジック(総なめ)
          // for (j=0; j<newDatas.length; j++) {
          //   if (createDate(date).getTime() === newDatas[j].date) {
          //     // 更新
          //     newDatas[j]['abs'+res.data[i]['name']] = res.data[i]['abs'];
          //     newDatas[j]['rel'+res.data[i]['name']] = res.data[i]['rel'];
          //     exist = true;
          //     break;
          //   }
          // }

          // データ順が日次の昇順であることが保証されている場合のロジック(末尾だけのチェックで可)
          if (0 < newDatas.length) {
            j = newDatas.length - 1;
            if (createDate(date).getTime() === newDatas[j].date) {
              // 更新
              newDatas[j]['abs'+res.data[i]['name']] = res.data[i]['abs'];
              newDatas[j]['rel'+res.data[i]['name']] = res.data[i]['rel'];
              exist = true;
            }
          }

          if (!exist) {
            // 追加
            var newData = [];
            newData['date'] = createDate(date).getTime(); // UNIX時間で保持することでX軸の間隔を適正化
            newData['abs'+res.data[i]['name']] = res.data[i]['abs'];
            newData['rel'+res.data[i]['name']] = res.data[i]['rel'];
            newDatas.push(newData);
          }
        }
        setData(newDatas);

        // X軸目盛の間引き
        var newLcTicks = [];
        // 間隔取得
        var interval = Math.round(newDatas.length / displayCount);
        if (interval === 0) {
          interval = 1; // 間隔なしの場合
        }
        // 目盛数が溢れる場合は間隔を更に広げる
        var count = newDatas.length / interval;
        if (displayCount + 1 <= count) {
          interval++;
        }
        // 目盛生成
        for (i=0; i<newDatas.length; i+=interval) {
          newLcTicks.push(newDatas[i].date);
        }
        // 目盛更新
        setLcTicks(newLcTicks);

        // Warning回避のためだけの処理(特に意味ない処理)
        setToday(null);

        // 性能ログ出力
        console.log("描画時間：" + ((new Date()).getTime() - sExecTime) + "ms");
      })
      .catch((error) => {
        openAlert('更新に失敗しました。' + error);
      })
    }
  };

  // 自動更新
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (autoCheck.current.checked) {
        btHandleChange(null);
      }
    }, autoUpdateInterval);
    return () => {
      clearInterval(intervalId)
    };
  });

  // PNG保存
  const [getLinePng, { ref: lineRef }] = useCurrentPng();
  const savePng = useCallback(async () => {
    const png = await getLinePng();
    if (png) {
      var name = moment().format('YYYYMMDDHHmmss');
      FileSaver.saveAs(png, name + ".png"); // ダウンロードフォルダにファイル生成
    }
  }, [getLinePng]);

  // 表示 (Tooltip)
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className='custom-tooltip'>
          <p className='intro'>{new Date(label).toLocaleString()}</p>
          {payload.map((p) => (
            <p className='label' key={p.name}>{getTooltipLabel(label, p.name, p.value, data)}</p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Alertオープン
  const openAlert = (message) => {
    setAlertMessage(message);
    setOpen(true);
  };

  // Alertクローズ
  const closeAlert = () => {
    setOpen(false);
  };

  // Dateオブジェクト生成(iOS対応)
  const createDate = (d) => {
    if (typeof d === 'number') {
      return new Date(d);
    } else {
      // Handle as a string
      return new Date(d.replace(/-/g, '/'));
    }
  };

  // 表示 (全体)
  return (
    <div className='App'>
      <FormControl className={msClasses.formControl}>
        <InputLabel id='mutiple-select-label'>メーター番号</InputLabel>
        <Select
          labelId='mutiple-select-label'
          multiple
          value={selected}
          onChange={msHandleChange}
          renderValue={(selected) => selected.join(', ')}
          MenuProps={MenuProps}
          inputRef={nCond}
        >
          <MenuItem
            value='all'
            msClasses={{
              root: isAllSelected ? msClasses.selectedAll : ''
            }}
          >
            <ListItemIcon>
              <Checkbox
                msClasses={{ indeterminate: msClasses.indeterminateColor }}
                checked={isAllSelected}
                indeterminate={
                  selected.length > 0 && selected.length < msOptions.length
                }
              />
            </ListItemIcon>
            <ListItemText
              msClasses={{ primary: msClasses.selectAllText }}
              primary='Select All'
            />
          </MenuItem>
          {msOptions.map((msOption) => (
            <MenuItem key={msOption} value={msOption}>
              <ListItemIcon>
                <Checkbox checked={selected.indexOf(msOption) > -1} />
              </ListItemIcon>
              <ListItemText primary={msOption} />
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField className={tfClasses.formControl} label='開始日' variant='standard' type='date' inputRef={sCond} defaultValue={today}/>
      <TextField className={tfClasses.formControl} label='終了日' variant='standard' type='date' inputRef={eCond} defaultValue={today}/>
      <Button className={btClasses.formControl} variant='contained' onClick={btHandleChange} size='large'>更新</Button>
      <Button className={btClasses.formControl} variant='contained' onClick={savePng} size='large'>保存</Button>
      <FormControlLabel control={<Checkbox className={cbClasses.formControl} inputRef={autoCheck}/>} label='自動更新'/>
      <br/>
      <LineChart ref={lineRef} width={gw} height={gh} data={data} margin={{top:16, right:48, bottom:0, left:32}}>
        <CartesianGrid strokeDasharray='3 3'/>
        <XAxis
          dataKey='date'
          stroke='#000000'
          type='number'
          domain={['dataMin', 'dataMax']}
          label={{value: '日時', offset: -10, position: 'insideBottomRight'}}
          ticks={lcTicks}
          tickFormatter={(date) => getDateLabel(date)}/>
        <YAxis
          stroke='#000000'
          label={{value:'割合値', offset: -10, angle: -90, position: 'insideLeft'}}
          domain={[0, 100]}/>
        <Legend verticalAlign='bottom' height={36} />
        <Tooltip content={<CustomTooltip />} />
        {lcOptions.map((lcOption) => (
          <Line type='monotone' connectNulls dataKey={lcOption.val} name={lcOption.key} stroke={lcOption.color} key={lcOption.key} dot={false}/>
        ))}
      </LineChart>
      <Dialog
        open={open}
        onClose={closeAlert}
        aria-labelledby='alert-dialog-title'
        aria-describedby='alert-dialog-description'
      >
        <DialogTitle id='alert-dialog-title'>
          {'予兆検知管理コンソール'}
        </DialogTitle>
        <DialogContent>
          <DialogContentText id='alert-dialog-description'>
            {alertMessage}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeAlert} autoFocus>
            OK
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default App;
